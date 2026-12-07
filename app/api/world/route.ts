import { NextResponse } from "next/server";
import { GENRES, tmdb, toLite, tmdbConfigured } from "@/lib/tmdb";
import { COUNTRY_BY_CODE, WORLD_GENRES, WORLD_SORTS } from "@/lib/world-countries";
import type { FilmCountry, WorldSort } from "@/lib/world-countries";
import type { TitleLite } from "@/lib/types";

type RawDiscover = { results?: any[] };

const genreId = (name: string | null): number | null => {
  if (!name) return null;
  const key = name as keyof typeof GENRES.movie;
  return WORLD_GENRES.includes(name) ? GENRES.movie[key] ?? null : null;
};

const YEARS = 365 * 86_400_000;

/**
 * Films produced in a country. `with_origin_country` is the production country
 * TMDB records for a title — never a filming location, never a spoken language.
 */
function paramsFor(sort: WorldSort, genre: number | null, lang: string | null) {
  const params: Record<string, string | number | boolean | undefined> = {
    include_adult: false,
    "vote_count.gte": 25,
    with_genres: genre ?? undefined,
    with_original_language: lang ?? undefined,
  };

  switch (sort) {
    case "top":
      params.sort_by = "vote_average.desc";
      params["vote_count.gte"] = 250;
      break;
    case "hidden":
      params.sort_by = "vote_average.desc";
      params["vote_count.gte"] = 30;
      params["vote_count.lte"] = 900;
      params["vote_average.gte"] = 6.8;
      break;
    case "classic":
      params.sort_by = "vote_average.desc";
      params["vote_count.gte"] = 90;
      params["primary_release_date.lte"] = "1995-12-31";
      break;
    case "recent":
      params.sort_by = "popularity.desc";
      params["vote_count.gte"] = 5;
      params["primary_release_date.gte"] = new Date(Date.now() - 3 * YEARS).toISOString().slice(0, 10);
      break;
    default:
      params.sort_by = "popularity.desc";
      params["vote_count.gte"] = 60;
  }

  return params;
}

async function discover(code: string, sort: WorldSort, genre: number | null, lang: string | null): Promise<TitleLite[]> {
  const params = { ...paramsFor(sort, genre, lang), with_origin_country: code };
  const res = await tmdb<RawDiscover>("/discover/movie", params);
  return (res.results ?? []).slice(0, 14).map((r) => toLite(r, "movie"));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const country: FilmCountry | null = COUNTRY_BY_CODE.get((url.searchParams.get("code") ?? "").toUpperCase()) ?? null;
  if (!country) return NextResponse.json({ error: "Unknown country" }, { status: 400 });
  if (!tmdbConfigured) return NextResponse.json({ configured: false, items: [], popular: [], gems: [] });

  const requested = url.searchParams.get("sort") ?? "popular";
  const sort = (WORLD_SORTS.some((s) => s.id === requested) ? requested : "popular") as WorldSort;
  const genre = genreId(url.searchParams.get("genre"));
  const langParam = (url.searchParams.get("lang") ?? "").trim().toLowerCase();
  const lang = /^[a-z]{2,3}$/.test(langParam) ? langParam : null;

  try {
    const [items, popularRaw, gemsRaw] = await Promise.all([
      discover(country.code, sort, genre, lang),
      discover(country.code, "popular", genre, lang),
      discover(country.code, "hidden", genre, lang),
    ]);

    return NextResponse.json(
      {
        configured: true,
        country: country.code,
        sort,
        items,
        popular: popularRaw.slice(0, 4),
        gems: gemsRaw.slice(0, 3),
      },
      { headers: { "cache-control": "public, max-age=1800, stale-while-revalidate=86400" } },
    );
  } catch {
    return NextResponse.json({ configured: true, items: [], popular: [], gems: [] });
  }
}
