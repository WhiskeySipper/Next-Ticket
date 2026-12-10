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
/** Enough at once to keep a poster wall filling in, few enough for OMDb limits. */
const CONCURRENCY = 8;

async function lookup(type: string, id: number): Promise<number | null> {
  let imdbId: string | null = null;
  try {
    const ext = await tmdb<{ imdb_id?: string | null }>(`/${type}/${id}/external_ids`, {}, 60 * 60 * 24);
    imdbId = ext?.imdb_id ?? null;
  } catch {
    imdbId = null;
  }

  const ratings = await fetchRatings(imdbId, null, 0);
  return ratings.imdb.score;
}

async function scoreOne(raw: string): Promise<{ key: string; score: number | null }> {
  const [type, idText] = raw.split(":");
  const id = Number(idText);
  if (!id || (type !== "movie" && type !== "tv")) return { key: raw, score: null };

  const hit = cache.get(raw);
  if (hit && Date.now() - hit.at < (hit.score === null ? MISS_TTL : TTL)) {
    return { key: raw, score: hit.score };
  }

  let pending = inFlight.get(raw);
  if (!pending) {
    pending = lookup(type, id).finally(() => inFlight.delete(raw));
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
  ].slice(0, 24);

  const ratings: Record<string, number> = {};
  for (const r of await scoreAll(items)) if (r.score !== null) ratings[r.key] = r.score;

  return NextResponse.json(
    { ratings, configured: true },
    { headers: { "cache-control": "public, max-age=3600, stale-while-revalidate=86400" } },
  );
}
