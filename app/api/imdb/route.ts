import { NextResponse } from "next/server";
import { fetchRatings, omdbConfigured } from "@/lib/omdb";
import { tmdb } from "@/lib/tmdb";

export const runtime = "nodejs";

const TTL = 1000 * 60 * 60 * 24;
/** A miss may be a dropped call rather than a missing score, so it retries sooner. */
const MISS_TTL = 1000 * 60 * 5;
const cache = new Map<string, { score: number | null; at: number }>();
/** One lookup per title even when two batches ask for it at the same time. */
const inFlight = new Map<string, Promise<number | null>>();
/** OMDb drops calls when many arrive at once, so the pool stays small. */
const CONCURRENCY = 4;
/**
 * A Worker allows 50 outgoing calls per request. Each title needs one TMDB call
 * and one or two OMDb calls, so a request keeps to 12 titles.
 */
const MAX_ITEMS = 12;
/** IMDb ids are stable, so a retry does not ask TMDB again. */
const imdbIds = new Map<string, string | null>();
/** A page load asks for several batches at once, so the OMDb cap is shared. */
const OMDB_PARALLEL = 3;
let omdbActive = 0;
const omdbWaiting: Array<() => void> = [];

/** Runs one provider call, and never more than OMDB_PARALLEL of them at once. */
async function withOmdbSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (omdbActive >= OMDB_PARALLEL) {
    await new Promise<void>((resolve) => omdbWaiting.push(resolve));
  } else {
    omdbActive += 1;
  }
  try {
    return await fn();
  } finally {
    const next = omdbWaiting.shift();
    if (next) next();
    else omdbActive -= 1;
  }
}
/** Titles that came back empty get a second, slower pass. */
const RETRY_GAP_MS = 200;

async function lookup(key: string, type: string, id: number): Promise<number | null> {
  let imdbId = imdbIds.get(key) ?? null;
  if (imdbId === null && !imdbIds.has(key)) {
    try {
      const ext = await tmdb<{ imdb_id?: string | null }>(`/${type}/${id}/external_ids`, {}, 60 * 60 * 24);
      imdbId = ext?.imdb_id ?? null;
    } catch {
      imdbId = null;
    }
    // Only a known link is remembered, so a dropped TMDB call is asked again.
    if (imdbId) imdbIds.set(key, imdbId);
  }

  const ratings = await withOmdbSlot(() => fetchRatings(imdbId, null, 0));
  return ratings.imdb.score;
}

async function scoreOne(raw: string, fresh = false): Promise<{ key: string; score: number | null }> {
  const [type, idText] = raw.split(":");
  const id = Number(idText);
  if (!id || (type !== "movie" && type !== "tv")) return { key: raw, score: null };

  const hit = cache.get(raw);
  if (!fresh && hit && Date.now() - hit.at < (hit.score === null ? MISS_TTL : TTL)) {
    return { key: raw, score: hit.score };
  }

  let pending = inFlight.get(raw);
  if (!pending) {
    pending = lookup(raw, type, id).finally(() => inFlight.delete(raw));
    inFlight.set(raw, pending);
  }

  const score = await pending;
  cache.set(raw, { score, at: Date.now() });
  return { key: raw, score };
}

/** Runs the whole batch through a small pool, so one slow title cannot block the rest. */
async function scoreAll(items: string[]) {
  const results: { key: string; score: number | null }[] = [];
  let cursor = 0;

  const worker = async () => {
    while (cursor < items.length) {
      const raw = items[cursor];
      cursor += 1;
      results.push(await scoreOne(raw).catch(() => ({ key: raw, score: null })));
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker));

  // Second pass, slower and narrower, for the titles OMDb dropped the first time.
  const missed = results.filter((r) => r.score === null).map((r) => r.key);
  if (missed.length > 0) {
    let retryCursor = 0;
    const retryWorker = async () => {
      while (retryCursor < missed.length) {
        const raw = missed[retryCursor];
        retryCursor += 1;
        await new Promise((resolve) => setTimeout(resolve, RETRY_GAP_MS));
        const again = await scoreOne(raw, true).catch(() => ({ key: raw, score: null }));
        const at = results.findIndex((r) => r.key === raw);
        if (at >= 0) results[at] = again;
      }
    };
    await Promise.all(Array.from({ length: Math.min(2, missed.length) }, retryWorker));
  }

  return results;
}

/** GET /api/imdb?items=movie:157336,tv:1399 — batched IMDb scores for posters. */
export async function GET(request: Request) {
  if (!omdbConfigured) return NextResponse.json({ ratings: {}, configured: false });

  const items = [
    ...new Set(
      (new URL(request.url).searchParams.get("items") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ].slice(0, MAX_ITEMS);

  const ratings: Record<string, number> = {};
  let missing = 0;
  for (const r of await scoreAll(items)) {
    if (r.score !== null) ratings[r.key] = r.score;
    else missing += 1;
  }

  // A partial answer is kept nowhere, so a dropped call cannot linger in a
  // browser or edge cache and hide a score that exists.
  const cacheControl =
    missing === 0 ? "public, max-age=3600, stale-while-revalidate=86400" : "no-store";

  return NextResponse.json(
    { ratings, configured: true, missing },
    { headers: { "cache-control": cacheControl } },
  );
}
