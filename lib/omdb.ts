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
  Error?: string;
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

/** OMDb answers a dropped call with HTTP 200 and this body. */
const TRANSIENT = /getting data|temporar|try again|too many|unavailable|invalid response/i;
/** The daily call allowance is spent: asking again only wastes calls. */
const LIMIT = /limit reached/i;
const LIMIT_PAUSE_MS = 1000 * 60 * 15;
let pausedUntil = 0;
const ATTEMPTS = 2;

/**
 * Ask OMDb once, and ask again when the reply says the call was dropped.
 * The answer is never stored in the Next data cache: a stored error body would
 * hide a real score for a day.
 */
async function requestOmdb(url: URL): Promise<OmdbResponse | null> {
  if (Date.now() < pausedUntil) return null;

  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 250 * attempt));

    let res: Response;
    try {
      res = await fetch(url, { cache: "no-store" });
    } catch {
      continue;
    }

    if (!res.ok) {
      if (res.status === 429 || res.status >= 500) continue;
      return null;
    }

    const data = (await res.json().catch(() => null)) as OmdbResponse | null;
    if (!data) continue;
    const message = String(data.Error ?? "");
    if (data.Response === "False" && LIMIT.test(message)) {
      pausedUntil = Date.now() + LIMIT_PAUSE_MS;
      return null;
    }
    if (data.Response === "False" && TRANSIENT.test(message)) continue;
    return data;
  }
  return null;
}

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
    return emptyRatings(tmdbVote, tmdbVotes);
  }

  const url = new URL("https://www.omdbapi.com/");
  url.searchParams.set("apikey", OMDB_KEY);
  url.searchParams.set("i", imdbId);
  url.searchParams.set("tomatoes", "true");

  const data = await requestOmdb(url);
  if (!data || data.Response === "False") return emptyRatings(tmdbVote, tmdbVotes);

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
}
