import "server-only";

import type { MediaType, TitleLite } from "./types";

const API = "https://api.themoviedb.org/3";
const KEY = process.env.TMDB_API_KEY?.trim();
const TOKEN = process.env.TMDB_ACCESS_TOKEN?.trim();

export const tmdbConfigured = Boolean(KEY || TOKEN);

export class TmdbError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function tmdb<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {},
  // Six hours, not one: every cached response costs one KV write on the free
  // plan (1,000 a day), so the catalogue is refreshed less often than that.
  revalidate = 60 * 60 * 6,
): Promise<T> {
  if (!tmdbConfigured) throw new TmdbError("TMDB_NOT_CONFIGURED", 503);

  const url = new URL(API + path);
  url.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== false) url.searchParams.set(k, String(v));
  }
  if (!url.searchParams.get("region")) url.searchParams.set("region", "US");

  const headers: Record<string, string> = { accept: "application/json" };
  if (TOKEN && TOKEN.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${TOKEN}`;
  } else if (KEY) {
    url.searchParams.set("api_key", KEY);
  } else if (TOKEN) {
    url.searchParams.set("api_key", TOKEN);
  }

  let lastError: TmdbError | null = null;

  // A single dropped connection used to empty a whole rail (or a whole map), so
  // transient failures get one more chance before they reach the UI.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const res = await fetch(url, { headers, next: { revalidate } });
    if (res.ok) return (await res.json()) as T;

    const body = await res.text().catch(() => "");
    lastError = new TmdbError(`TMDB ${res.status}: ${body.slice(0, 180)}`, res.status);
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable) break;
    await new Promise((resolve) => setTimeout(resolve, 220));
  }

  throw lastError ?? new TmdbError("TMDB request failed", 500);
}

export const img = (path: string | null | undefined, size = "w500"): string | null =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

type Raw = Record<string, any>;

export const GENRE_NAME = new Map<number, string>();

/** TMDB genre ids — stable across the API. */
export const GENRES = {
  movie: {
    Action: 28,
    Adventure: 12,
    Animation: 16,
    Comedy: 35,
    Crime: 80,
    Documentary: 99,
    Drama: 18,
    Family: 10751,
    Fantasy: 14,
    History: 36,
    Horror: 27,
    Music: 10402,
    Mystery: 9648,
    Romance: 10749,
    "Science Fiction": 878,
    Thriller: 53,
    War: 10752,
    Western: 37,
  },
  tv: {
    "Action & Adventure": 10759,
    Animation: 16,
    Comedy: 35,
    Crime: 80,
    Documentary: 99,
    Drama: 18,
    Family: 10751,
    Kids: 10762,
    Mystery: 9648,
    Reality: 10764,
    "Sci-Fi & Fantasy": 10765,
    War: 10768,
    Western: 37,
  },
};

for (const [name, id] of Object.entries(GENRES.movie)) GENRE_NAME.set(id, name);
for (const [name, id] of Object.entries(GENRES.tv)) {
  if (!GENRE_NAME.has(id)) GENRE_NAME.set(id, name);
}

const titleOf = (raw: Raw): string => raw.title ?? raw.name ?? "Untitled";
const dateOf = (raw: Raw): string | null => raw.release_date ?? raw.first_air_date ?? null;

export function toLite(raw: Raw, fallbackType: MediaType = "movie"): TitleLite {
  const type: MediaType = raw.media_type === "tv" || raw.media_type === "movie" ? raw.media_type : fallbackType;
  const date = dateOf(raw);
  return {
    id: raw.id,
    type,
    title: titleOf(raw),
    year: date ? date.slice(0, 4) : null,
    poster: img(raw.poster_path, "w500"),
    backdrop: img(raw.backdrop_path, "w1280"),
    overview: raw.overview ?? "",
    vote: typeof raw.vote_average === "number" && raw.vote_average > 0 ? Number(raw.vote_average.toFixed(1)) : null,
    releaseDate: date,
    votes: raw.vote_count ?? 0,
    genres: Array.isArray(raw.genres)
      ? raw.genres.map((g: Raw) => g.name)
      : (raw.genre_ids ?? [])
          .map((id: number) => GENRE_NAME.get(id))
          .filter((name: string | undefined): name is string => Boolean(name)),
    popularity: raw.popularity ?? 0,
    originalLanguage: raw.original_language ?? null,
  };
}

export const genreIds = (names: string[]): string => names.filter(Boolean).join("%7C");

export function dedupe(items: TitleLite[]): TitleLite[] {
  const seen = new Set<string>();
  return items.filter((i) => {
    const key = `${i.type}:${i.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** TMDB genre ids — stable, mirrored from GENRES above. */

export function movieGenreId(name: string): number | undefined {
  return (GENRES.movie as Record<string, number>)[name];
}
