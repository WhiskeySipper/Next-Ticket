import "server-only";

import type { Ratings } from "./types";

const OMDB_KEY = process.env.OMDB_API_KEY?.trim();
export const omdbConfigured = Boolean(OMDB_KEY);

export const emptyRatings = (tmdbVote: number | null, tmdbVotes: number, source: string | null = null): Ratings => ({
  imdb: { score: null },
  rtCritics: { score: null },
  rtAudience: { score: null },
  metacritic: { score: null },
  tmdb: { score: tmdbVote, votes: tmdbVotes },
  source,
});

type OmdbResponse = {
  Response: string;
  imdbRating?: string;
  imdbVotes?: string;
  Metascore?: string;
  Ratings?: { Source: string; Value: string }[];
};

const pct = (value?: string): number | null => {
  if (!value) return null;
  const n = Number.parseFloat(value.replace("%", ""));
  return Number.isFinite(n) ? Math.round(n) : null;
};

/**
 * Third-party scores come only from a licensed provider (OMDb), keyed by IMDb id.
 * If no provider is configured every field stays null and the UI says "Not available".
 * We never estimate or back-fill a missing score.
 */
export async function fetchRatings(
  imdbId: string | null,
  tmdbVote: number | null,
  tmdbVotes: number,
): Promise<Ratings> {
  if (!OMDB_KEY || !imdbId) {
    if (imdbId && !OMDB_KEY) return emptyRatings(tmdbVote, tmdbVotes);
    return emptyRatings(tmdbVote, tmdbVotes);
  }

  try {
    const url = new URL("https://www.omdbapi.com/");
    url.searchParams.set("apikey", OMDB_KEY);
    url.searchParams.set("i", imdbId);
    url.searchParams.set("tomatoes", "true");
    const res = await fetch(url, { next: { revalidate: 60 * 60 * 24 } });
    if (!res.ok) return emptyRatings(tmdbVote, tmdbVotes);
    const data = (await res.json()) as OmdbResponse;
    if (data.Response === "False") return emptyRatings(tmdbVote, tmdbVotes);

    const critics = data.Ratings?.find((r) => r.Source === "Rotten Tomatoes");
    const meta = data.Metascore && data.Metascore !== "N/A" ? Number(data.Metascore) : null;

    return {
      imdb: {
        score: data.imdbRating && data.imdbRating !== "N/A" ? Number(data.imdbRating) : null,
        votes: data.imdbVotes && data.imdbVotes !== "N/A" ? data.imdbVotes : null,
      },
      rtCritics: { score: pct(critics?.Value) },
      rtAudience: { score: null },
      metacritic: { score: Number.isFinite(meta) ? meta : null },
      tmdb: { score: tmdbVote, votes: tmdbVotes },
      source: "OMDb",
    };
  } catch {
    return emptyRatings(tmdbVote, tmdbVotes);
  }
}
