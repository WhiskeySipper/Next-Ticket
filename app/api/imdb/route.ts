import { NextResponse } from "next/server";
import { fetchRatings, omdbConfigured } from "@/lib/omdb";
import { tmdb } from "@/lib/tmdb";

export const runtime = "nodejs";

const TTL = 1000 * 60 * 60 * 24;
const cache = new Map<string, { score: number | null; at: number }>();

async function scoreOne(raw: string): Promise<{ key: string; score: number | null }> {
  const [type, idText] = raw.split(":");
  const id = Number(idText);
  if (!id || (type !== "movie" && type !== "tv")) return { key: raw, score: null };

  const hit = cache.get(raw);
  if (hit && Date.now() - hit.at < TTL) return { key: raw, score: hit.score };

  let imdbId: string | null = null;
  try {
    const ext = await tmdb<{ imdb_id?: string | null }>(`/${type}/${id}/external_ids`, {}, 60 * 60 * 24);
    imdbId = ext?.imdb_id ?? null;
  } catch {
    imdbId = null;
  }

  const ratings = await fetchRatings(imdbId, null, 0);
  const score = ratings.imdb.score;
  cache.set(raw, { score, at: Date.now() });
  return { key: raw, score };
}

/** GET /api/imdb?items=movie:157336,tv:1399 — batched IMDb scores for posters. */
export async function GET(request: Request) {
  if (!omdbConfigured) return NextResponse.json({ ratings: {}, configured: false });

  const items = (new URL(request.url).searchParams.get("items") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 24);

  const ratings: Record<string, number> = {};
  // Four at a time: OMDb keys carry a daily call budget.
  for (let i = 0; i < items.length; i += 4) {
    const chunk = items.slice(i, i + 4);
    const results = await Promise.all(
      chunk.map((raw) => scoreOne(raw).catch(() => ({ key: raw, score: null }))),
    );
    for (const r of results) if (r.score !== null) ratings[r.key] = r.score;
  }

  return NextResponse.json(
    { ratings, configured: true },
    { headers: { "cache-control": "public, max-age=3600, stale-while-revalidate=86400" } },
  );
}
