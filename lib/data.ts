import type {
  BuilderAnswers,
  MapGroup,
  MediaType,
  PickResult,
  Ratings,
  SearchResult,
  Section,
  SimilarItem,
  TitleDetail,
  TitleLite,
  WatchProvider,
} from "./types";
import { affinity } from "./affinity";
import { fetchRatings, omdbConfigured } from "./omdb";
import { dedupe, GENRES, img, tmdb, tmdbConfigured, toLite } from "./tmdb";
import { PLATFORMS, PLATFORM_REGION, type PlatformCard } from "./platforms";

export const live = tmdbConfigured;
export const ratingsLive = omdbConfigured;
export const REGION = (process.env.TMDB_REGION || "IN").toUpperCase();

const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number.parseFloat(v) : (v as number);
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch {
    return fallback;
  }
}

/* ------------------------------------------------------------------ *
 * Sample mode helpers — clearly labelled catalogue, zero invented scores
 * ------------------------------------------------------------------ */

const sampleAll = async () => (await import("./sample")).sampleTitles;

export const notConfiguredRatings = (vote: number | null = null): Ratings => ({
  imdb: { score: null },
  rtCritics: { score: null },
  rtAudience: { score: null },
  metacritic: { score: null },
  tmdb: { score: vote, votes: 0 },
  source: null,
});

function sampleRows(): Section[] {
  const all = sampleLiteCache;
  const pick = (fn: (t: TitleLite & Record<string, any>) => boolean, n = 14) =>
    all.filter(fn).slice(0, n).map(strip);
  const tv = all.filter((t) => t.type === "tv");
  return [
    {
      id: "trending",
      title: "Trending Now",
      blurb: "What the whole queue is talking about this week.",
      href: "/movies",
      items: all.slice(0, 12).map(strip),
    },
    {
      id: "popular",
      title: "Popular Movies",
      blurb: "Crowd-pleasers with serious staying power.",
      href: "/movies",
      items: all.filter((t) => t.type === "movie").slice(8, 22).map(strip),
    },
    {
      id: "upcoming",
      title: "Upcoming Movies",
      blurb: "Titles on the way to a screen near you.",
      href: "/movies",
      items: pick((t) => Number(t.year) >= 2022, 14),
    },
    {
      id: "top",
      title: "Top Rated Movies",
      blurb: "The ones that hold up on every rewatch.",
      href: "/movies",
      items: pick((t) => (t as any)._tags?.includes("classic") || (t as any)._tags?.includes("epic"), 12),
    },
    {
      id: "hidden",
      title: "Hidden Gems",
      blurb: "Underrated and underseen films worth discovering.",
      href: "/movies",
      items: pick((t) => (t as any)._tags?.includes("gems"), 12),
    },
    {
      id: "underrated",
      title: "Underrated Movies",
      blurb: "Better than their reputation suggests.",
      href: "/movies",
      items: pick((t) => (t as any)._tags?.includes("underrated") || (t as any)._tags?.includes("gems"), 10),
    },
    {
      id: "tv",
      title: "Popular TV Shows",
      blurb: "Long-form stories worth clearing a weekend for.",
      href: "/tv",
      items: pick((t) => t.type === "tv", 10),
    },
    {
      id: "anime",
      title: "Anime Picks",
      blurb: "Hand-drawn worlds, devastating endings.",
      href: "/anime",
      items: pick((t) => (t as any)._tags?.includes("anime"), 10),
    },
    {
      id: "date",
      title: "Made for Two",
      blurb: "Romance, the good kind, and more.",
      href: "/movies?genre=Romance",
      items: pick((t) => (t as any)._tags?.includes("date"), 10),
    },
    {
      id: "comfort",
      title: "Your Next Comfort Watch",
      blurb: "Cozy films for slow nights.",
      href: "/movies",
      items: pick((t) => (t as any)._tags?.includes("comfort") || (t as any)._tags?.includes("feelgood"), 14),
    },
    {
      id: "recent",
      title: "Recently Added",
      blurb: "Fresh arrivals in the lobby.",
      href: "/movies",
      items: all.slice(-10).reverse().map(strip),
    },
    {
      id: "recs",
      title: "Our Recommendations",
      blurb: "The booth's own shortlist.",
      href: "/movies",
      items: pick((t) => (t as any)._tags?.includes("emotional") || (t as any)._tags?.includes("mind"), 12),
    },
  ].map((s) => ({ ...s, items: s.items.filter((i) => i.type === (s.id === "tv" || s.id === "anime" ? "tv" : i.type)) }));
}

const strip = (t: TitleLite): TitleLite => ({
  id: t.id,
  type: t.type,
  title: t.title,
  year: t.year,
  poster: t.poster,
  backdrop: t.backdrop,
  overview: t.overview,
  vote: t.vote,
  votes: t.votes,
  genres: t.genres,
  popularity: t.popularity,
});

let sampleLiteCache: TitleLite[] = [];
async function ensureSample() {
  if (!sampleLiteCache.length) {
    const { sampleLite } = await import("./sample");
    sampleLiteCache = sampleLite;
  }
  return sampleLiteCache;
}

/* ------------------------------------------------------------------ *
 * Homepage rows
 * ------------------------------------------------------------------ */

export async function getRows(): Promise<{ configured: boolean; sections: Section[] }> {
  if (!live) {
    await ensureSample();
    return { configured: false, sections: sampleRows() };
  }

  const today = new Date().toISOString().slice(0, 10);
  // "Hidden Gems" wants films with an afterlife, so this year's 9.1-rated
  // openings stay out of it.
  const settled = new Date(Date.now() - 2 * 365 * 86_400_000).toISOString().slice(0, 10);
  const released = { "primary_release_date.lte": today };
  const aired = { "first_air_date.lte": today };

  const [trending, popular, upcoming, top, hidden, underrated, tvPop, anime, date, recent, recs, comfort] =
    await Promise.all([
      safe(tmdb<any>("/trending/all/week"), { results: [] }),
      safe(tmdb<any>("/movie/popular"), { results: [] }),
      safe(tmdb<any>("/movie/upcoming"), { results: [] }),
      safe(
        tmdb<any>("/discover/movie", {
          sort_by: "vote_average.desc",
          "vote_count.gte": 5000,
          "vote_average.gte": 7.6,
          ...released,
        }),
        { results: [] },
      ),
      safe(
        tmdb<any>("/discover/movie", {
          sort_by: "vote_average.desc",
          "vote_count.gte": 400,
          "vote_count.lte": 4000,
          "vote_average.gte": 7.4,
          "primary_release_date.lte": settled,
        }),
        { results: [] },
      ),
      safe(
        tmdb<any>("/discover/movie", {
          sort_by: "popularity.asc",
          "vote_average.gte": 7,
          "vote_count.gte": 600,
          ...released,
        }),
        { results: [] },
      ),
      safe(tmdb<any>("/tv/popular"), { results: [] }),
      safe(
        tmdb<any>("/discover/tv", {
          with_genres: GENRES.tv.Animation,
          with_origin_country: "JP",
          sort_by: "vote_count.desc",
          "vote_count.gte": 1500,
          "vote_average.gte": 8.3,
          ...aired,
        }),
        { results: [] },
      ),
      safe(
        tmdb<any>("/discover/movie", {
          with_genres: GENRES.movie.Romance,
          without_genres: "28",
          "vote_average.gte": 7,
          "vote_count.gte": 800,
          sort_by: "popularity.desc",
          ...released,
        }),
        { results: [] },
      ),
      safe(tmdb<any>("/movie/now_playing"), { results: [] }),
      // "Our Recommendations" used the same query as Top Rated, so the page
      // showed the same six films twice. This is a distinct shortlist of
      // well-liked, mid-profile films instead.
      safe(
        tmdb<any>("/discover/movie", {
          sort_by: "popularity.desc",
          "vote_count.gte": 1000,
          "vote_average.gte": 7.6,
          "primary_release_date.gte": "1990-01-01",
          "primary_release_date.lte": "2015-12-31",
        }),
        { results: [] },
      ),
      safe(
        tmdb<any>("/discover/movie", {
          with_genres: "35|10751|16",
          without_genres: "27,28,53,80,9648",
          sort_by: "popularity.desc",
          "vote_count.gte": 500,
          "vote_average.gte": 7.2,
          ...released,
        }),
        { results: [] },
      ),
    ]);

  const lites = (r: any, type: MediaType = "movie") =>
    (r.results ?? []).slice(0, 16).map((x: any) => toLite(x, x.media_type === "tv" ? "tv" : type));

  return {
    configured: true,
    sections: [
      { id: "trending", title: "Trending Now", blurb: "What the whole queue is talking about this week.", href: "/movies", items: lites(trending) },
      { id: "popular", title: "Popular Movies", blurb: "Crowd-pleasers with serious staying power.", href: "/movies", items: lites(popular) },
      { id: "upcoming", title: "Upcoming Movies", blurb: "Titles on the way to a screen near you.", href: "/movies", items: lites(upcoming) },
      { id: "top", title: "Top Rated Movies", blurb: "The ones that hold up on every rewatch.", href: "/movies", items: lites(top) },
      { id: "hidden", title: "Hidden Gems", blurb: "Underrated and underseen films worth discovering.", href: "/movies", items: lites(hidden) },
      { id: "underrated", title: "Underrated Movies", blurb: "Better than their reputation suggests.", href: "/movies", items: lites(underrated) },
      { id: "tv", title: "Popular TV Shows", blurb: "Long-form stories worth clearing a weekend for.", href: "/tv", items: lites(tvPop, "tv") },
      { id: "anime", title: "Anime Picks", blurb: "Hand-drawn worlds, devastating endings.", href: "/anime", items: lites(anime, "tv") },
      { id: "date", title: "Made for Two", blurb: "Romance, the good kind, and more.", href: "/movies?genre=Romance", items: lites(date) },
      { id: "comfort", title: "Your Next Comfort Watch", blurb: "Cozy films for slow nights.", href: "/movies", items: lites(comfort) },
      { id: "recent", title: "Recently Added", blurb: "Fresh arrivals in the lobby.", href: "/movies", items: lites(recent) },
      { id: "recs", title: "Our Recommendations", blurb: "The booth's own shortlist.", href: "/movies", items: lites(recs) },
    ],
  };
}

export async function heroBackdrop(): Promise<TitleLite | null> {
  if (!live) {
    const all = await ensureSample();
    return all[0] ?? null;
  }
  const res = await safe(tmdb<any>("/trending/movie/week"), { results: [] });
  const withArt = (res.results ?? []).find((x: any) => x.backdrop_path);
  return withArt ? toLite(withArt) : null;
}

/* ------------------------------------------------------------------ *
 * Browse
 * ------------------------------------------------------------------ */

export type BrowseOpts = {
  media: "movie" | "tv" | "anime" | "all";
  genre?: string;
  decade?: string;
  language?: string;
  minVote?: string;
  sort?: string;
  page?: number;
};

const LANG_CODE: Record<string, string> = {
  English: "en",
  Malayalam: "ml",
  Hindi: "hi",
  Tamil: "ta",
  Telugu: "te",
  Korean: "ko",
  Japanese: "ja",
  Spanish: "es",
  French: "fr",
  German: "de",
  Portuguese: "pt",
};

const decadeRange = (d?: string): { gte?: string; lte?: string } => {
  const map: Record<string, [string, string]> = {
    "2020s": ["2020-01-01", "2029-12-31"],
    "2010s": ["2010-01-01", "2019-12-31"],
    "2000s": ["2000-01-01", "2009-12-31"],
    "1990s": ["1990-01-01", "1999-12-31"],
    Classics: ["1930-01-01", "1989-12-31"],
  };
  const r = d ? map[d] : undefined;
  return r ? { gte: r[0], lte: r[1] } : {};
};

export async function browse(o: BrowseOpts): Promise<{ items: TitleLite[]; page: number; totalPages: number; configured: boolean }> {
  const page = Math.max(1, o.page ?? 1);
  if (!live) {
    await ensureSample();
    let items = sampleLiteCache.slice();
    if (o.media === "movie") items = items.filter((i) => i.type === "movie");
    if (o.media === "tv") items = items.filter((i) => i.type === "tv");
    if (o.media === "anime") items = items.filter((i) => (i as any)._tags?.includes("anime") || i.genres.includes("Animation"));
    if (o.genre) items = items.filter((i) => i.genres.some((g) => g.toLowerCase().includes(o.genre!.toLowerCase())));
    if (o.language) items = items.filter((i) => i.originalLanguage === o.language);
    if (o.decade) {
      const r = decadeRange(o.decade);
      items = items.filter((i) => i.year && r.gte && i.year >= r.gte.slice(0, 4) && r.lte && i.year <= r.lte.slice(0, 4));
    }
    const perPage = 24;
    return {
      items: items.slice((page - 1) * perPage, page * perPage),
      page,
      totalPages: Math.max(1, Math.ceil(items.length / perPage)),
      configured: false,
    };
  }

  const params: Record<string, string | number> = { page };
  const isTv = o.media === "tv" || o.media === "anime";
  let path = isTv ? "/discover/tv" : "/discover/movie";

  if (o.media === "anime") {
    params.with_genres = GENRES.tv.Animation;
    params.with_origin_country = "JP";
  } else if (o.genre) {
    const table = isTv ? GENRES.tv : GENRES.movie;
    const key = o.genre === "Historical" ? "History" : o.genre;
    const id = (table as Record<string, number>)[key];
    if (id) params.with_genres = id;
  }

  if (o.language && LANG_CODE[o.language]) params.with_original_language = LANG_CODE[o.language];
  const range = decadeRange(o.decade);
  if (range.gte) {
    params[isTv ? "first_air_date.gte" : "primary_release_date.gte"] = range.gte;
    params[isTv ? "first_air_date.lte" : "primary_release_date.lte"] = range.lte!;
  }
  if (o.minVote && o.minVote !== "any") {
    params["vote_average.gte"] = Number(o.minVote);
    params["vote_count.gte"] = 200;
  }

  const sorts: Record<string, string> = {
    popularity: "popularity.desc",
    rating: "vote_average.desc",
    newest: isTv ? "first_air_date.desc" : "primary_release_date.desc",
    oldest: isTv ? "first_air_date.asc" : "primary_release_date.asc",
    title: isTv ? "name.asc" : "original_title.asc",
  };
  params.sort_by = sorts[o.sort ?? "popularity"] ?? "popularity.desc";
  if (params.sort_by === "vote_average.desc") params["vote_count.gte"] = 300;

  const res = await safe(tmdb<any>(path, params), { results: [], total_pages: 1 });
  return {
    items: (res.results ?? []).map((x: any) => toLite(x, isTv ? "tv" : "movie")),
    page: res.page ?? page,
    totalPages: Math.min(res.total_pages ?? 1, 500),
    configured: true,
  };
}

/* ------------------------------------------------------------------ *
 * Platforms
 * ------------------------------------------------------------------ */

/**
 * The provider catalogue is the source of both the ids and the logo art, so a
 * rebrand (HBO Max → Max → HBO Max) never leaves a card pointing at nothing.
 */
export async function getPlatformDirectory(): Promise<{ configured: boolean; platforms: PlatformCard[] }> {
  let providers: any[] = [];
  if (live) {
    const res = await safe(
      tmdb<any>("/watch/providers/movie", { watch_region: PLATFORM_REGION }, 60 * 60 * 24),
      { results: [] },
    );
    providers = res.results ?? [];
  }

  // Provider names drift (Paramount+ became "Paramount Plus Premium"), so match
  // exactly first, then by prefix, and never let a reseller channel win.
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const isChannel = (name: string) => /channel/i.test(name);

  const platforms = PLATFORMS.map((def) => {
    const scored = providers
      .map((p) => {
        const name = String(p.provider_name ?? "");
        const flat = norm(name);
        const score = def.aliases.reduce((best, alias) => {
          const key = norm(alias);
          if (!key) return best;
          if (flat === key) return Math.max(best, 3);
          if (flat.startsWith(key) && flat.length - key.length <= 16) return Math.max(best, 2);
          return best;
        }, 0);
        return { p, score };
      })
      .filter((m) => m.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(isChannel(String(b.p.provider_name))) - Number(isChannel(String(a.p.provider_name))),
      );
    const entry = scored[0]?.p ?? providers.find((p) => p.provider_id === def.providerId) ?? null;
    return {
      slug: def.slug,
      name: def.name,
      logo: entry?.logo_path ? img(entry.logo_path, "w185") : null,
      providerId: entry?.provider_id ?? def.providerId,
    };
  });

  return { configured: live, platforms };
}

export async function getPlatformTitles(
  slug: string,
  media: "movie" | "tv" = "movie",
  page = 1,
): Promise<{
  platform: PlatformCard | null;
  items: TitleLite[];
  page: number;
  totalPages: number;
  configured: boolean;
}> {
  const { configured, platforms } = await getPlatformDirectory();
  const platform = platforms.find((p) => p.slug === slug) ?? null;
  if (!platform) return { platform: null, items: [], page, totalPages: 1, configured };

  if (!live) {
    await ensureSample();
    const items = sampleLiteCache.filter((i) => i.type === media).slice(0, 24);
    return { platform, items, page: 1, totalPages: 1, configured: false };
  }

  const res = await safe(
    tmdb<any>(`/discover/${media}`, {
      page: Math.max(1, page),
      sort_by: "popularity.desc",
      watch_region: PLATFORM_REGION,
      with_watch_providers: platform.providerId,
      with_watch_monetization_types: "flatrate",
      "vote_count.gte": 5,
    }),
    { results: [], total_pages: 1 },
  );

  return {
    platform,
    items: (res.results ?? []).map((r: any) => toLite(r, media)),
    page: res.page ?? page,
    totalPages: Math.min(res.total_pages ?? 1, 500),
    configured: true,
  };
}

/* ------------------------------------------------------------------ *
 * Search
 * ------------------------------------------------------------------ */

export async function search(q: string): Promise<SearchResult> {
  const query = q.trim();
  if (!query) return { items: [], people: [], configured: live };

  if (!live) {
    await ensureSample();
    const low = query.toLowerCase();
    const items = sampleLiteCache.filter(
      (i) =>
        i.title.toLowerCase().includes(low) ||
        i.genres.some((g) => g.toLowerCase().includes(low)) ||
        (i as any)._dir?.toLowerCase().includes(low),
    );
    return { items, people: [], configured: false };
  }

  const res = await safe(tmdb<any>("/search/multi", { query, include_adult: false }), { results: [] });
  const items: TitleLite[] = [];
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  const wanted = norm(query);
  const people: SearchResult["people"] = [];
  for (const r of res.results ?? []) {
    if (r.media_type === "person") {
      people.push({
        id: r.id,
        name: r.name,
        role: r.known_for_department === "Directing" ? "Director" : "Actor",
        profile: img(r.profile_path, "w185"),
      });
    } else if (r.media_type === "movie" || r.media_type === "tv") {
      items.push(toLite(r, r.media_type));
    }
  }
  // Exact titles must lead: typed "Dune" should never open on "Dune: Prophecy" just
  // because TMDB ranks the newer release higher.
  const rank = (item: TitleLite) => {
    const title = norm(item.title);
    if (title === wanted) return 4;
    if (title.startsWith(wanted)) return 3;
    if (title.includes(wanted)) return 2;
    return 1;
  };
  // Obscure same-name entries with no score and no artwork are noise in a results
  // grid (searching "parasite" listed a dozen blank "Parasite" records).
  const usable = items.filter((i) => i.year !== null && (i.votes > 0 || i.poster));
  usable.sort(
    (a, b) =>
      rank(b) - rank(a) ||
      (b.votes ?? 0) - (a.votes ?? 0) ||
      (b.popularity ?? 0) - (a.popularity ?? 0),
  );

  return { items: usable.slice(0, 12), people: people.slice(0, 4), configured: true };
}

/* ------------------------------------------------------------------ *
 * Detail
 * ------------------------------------------------------------------ */

function pickCertification(type: MediaType, payload: any): string | null {
  if (type === "movie") {
    const results = payload?.release_dates?.results ?? [];
    for (const region of [REGION, "US", "GB"]) {
      const entry = results.find((r: any) => r.iso_3166_1 === region);
      const cert = entry?.release_dates?.find((d: any) => d.certification)?.certification;
      if (cert) return cert;
    }
  } else {
    const results = payload?.content_ratings?.results ?? [];
    for (const region of [REGION, "US", "GB"]) {
      const cert = results.find((r: any) => r.iso_3166_1 === region)?.rating;
      if (cert) return cert;
    }
  }
  return null;
}

function pickProviders(payload: any): { providers: WatchProvider[]; region: string | null } {
  const byRegion = payload?.["watch/providers"]?.results ?? {};
  const regionKey = byRegion[REGION] ? REGION : byRegion.US ? "US" : null;
  if (!regionKey) return { providers: [], region: null };
  const entry = byRegion[regionKey];
  const out: WatchProvider[] = [];
  const push = (list: any[], kind: WatchProvider["kind"]) => {
    for (const p of list ?? []) {
      if (out.some((o) => o.name === p.provider_name)) continue;
      out.push({ name: p.provider_name, logo: img(p.logo_path, "w92"), kind, link: entry.link ?? null });
    }
  };
  push(entry.flatrate, "stream");
  push(entry.free, "free");
  push(entry.ads, "ads");
  push(entry.rent, "rent");
  push(entry.buy, "buy");
  return { providers: out, region: regionKey === "IN" ? "India" : regionKey };
}

export async function getTitle(type: MediaType, id: number): Promise<TitleDetail | null> {
  if (!live) {
    const { sampleTitles } = await import("./sample");
    const base = sampleTitles.find((t) => t.type === type && t.id === id);
    if (!base) return null;
    const recs = sampleSimilar(base, {});
    return { ...base, recommendations: recs.slice(0, 10).map(s => s), similar: recs.slice(0, 10).map(s => s) };
  }

  let raw: any;
  try {
    raw = await tmdb<any>(
      `/${type}/${id}`,
      {
        append_to_response:
          "credits,videos,keywords,external_ids,recommendations,similar,release_dates,content_ratings,watch/providers,images",
        include_image_language: "en,null",
      },
      60 * 60 * 6,
    );
  } catch {
    return null;
  }

  const lite = toLite({ ...raw, media_type: type }, type);
  const imdbId: string | null = raw.external_ids?.imdb_id ?? null;
  const ratings = await fetchRatings(imdbId, lite.vote, lite.votes);
  const crew: any[] = raw.credits?.crew ?? [];
  const director = crew.find((c) => c.job === "Director")?.name ?? null;
  const trailer =
    (raw.videos?.results ?? []).find((v: any) => v.site === "YouTube" && v.type === "Trailer" && v.official) ??
    (raw.videos?.results ?? []).find((v: any) => v.site === "YouTube" && v.type === "Trailer") ??
    null;

  const { providers, region } = pickProviders(raw);
  const keywordList = raw.keywords?.keywords ?? raw.keywords?.results ?? [];
  const logoArt = (raw.images?.logos ?? []).find((l: any) => l.iso_639_1 === "en") ?? (raw.images?.logos ?? [])[0] ?? null;

  return {
    ...lite,
    tagline: raw.tagline || null,
    runtime: raw.runtime ?? raw.episode_run_time?.[0] ?? null,
    seasons: raw.number_of_seasons ?? null,
    episodes: raw.number_of_episodes ?? null,
    director,
    creators: (raw.created_by ?? []).map((c: any) => c.name),
    cast: (raw.credits?.cast ?? []).slice(0, 12).map((c: any) => ({
      name: c.name,
      character: c.character || null,
      profile: img(c.profile_path, "w185"),
    })),
    originalLanguage: raw.original_language ?? null,
    certification: pickCertification(type, raw),
    releaseDate: raw.release_date ?? raw.first_air_date ?? null,
    status: raw.status ?? null,
    trailer: trailer ? { key: trailer.key, name: trailer.name, site: trailer.site } : null,
    providers,
    providerRegion: region,
    ratings,
    keywords: keywordList.map((k: any) => k.name),
    recommendations: (raw.recommendations?.results ?? []).slice(0, 14).map((r: any) => toLite(r, type)),
    similar: (raw.similar?.results ?? []).slice(0, 14).map((r: any) => toLite(r, type)),
    imdbId,
    // Just the lead studios — the first two as credited by the provider.
    productionCompanies: (raw.production_companies ?? []).slice(0, 2).map((c: any) => ({
      name: c.name,
      logo: img(c.logo_path, "w500"),
    })),
    logo: logoArt ? img(logoArt.file_path, "w500") : null,
    awards: [],
  };
}

/* ------------------------------------------------------------------ *
 * Movies Like
 * ------------------------------------------------------------------ */

export type SimilarFilters = { genre?: string; decade?: string; language?: string; minVote?: string };

function sampleSimilar(base: TitleDetail, filters: SimilarFilters, limit = 18): SimilarItem[] {
  const all = sampleLiteCache.length ? sampleLiteCache : [];
  const baseTags: string[] = (base as any)._tags ?? [];
  const baseKw = base.keywords;
  const items: SimilarItem[] = [];
  for (const t of all) {
    if (t.id === base.id && t.type === base.type) continue;
    const raw = (t as any);
    const tags: string[] = raw._tags ?? [];
    const sharedGenres = t.genres.filter((g) => base.genres.includes(g));
    const sharedTags = tags.filter((x) => baseTags.includes(x));
    const sameDirector = raw._dir && base.director && raw._dir === base.director;
    const sharedCast = (base.cast ?? []).filter((c) => (raw.cast ?? []).some((x: any) => x.name === c.name));
    const sharedKw = (raw.kw ?? []).filter((k: string) => baseKw.includes(k));
    let score = sharedGenres.length * 2 + sharedTags.length * 1.5 + sharedKw.length * 2;
    if (sameDirector) score += 3;
    score += sharedCast.length * 1.5;
    if (t.type === base.type) score += 0.5;
    if (score <= 0) continue;

    const why: string[] = [];
    if (sameDirector) why.push(`Same director: ${base.director}`);
    if (sharedCast.length) why.push(`Also features ${sharedCast[0].name}`);
    if (sharedGenres.length) why.push(`Shares the ${sharedGenres.join(" / ")} DNA`);
    if (sharedKw.length) why.push(`Similar themes: ${sharedKw.join(", ")}`);
    else if (sharedTags.length) why.push(`Same tone: ${sharedTags.join(", ")}`);

    items.push({ ...t, why: why.slice(0, 3), score });
  }
  let out = items.sort((a, b) => b.score - a.score);
  out = applySimilarFilters(out, filters);
  return out.slice(0, limit);
}

function applySimilarFilters<T extends TitleLite>(items: T[], f: SimilarFilters): T[] {
  let out = items;
  if (f.genre) out = out.filter((i) => i.genres.some((g) => g.toLowerCase() === f.genre!.toLowerCase()));
  if (f.language) {
    const code = LANG_CODE[f.language] ?? f.language;
    out = out.filter((i) => !i.originalLanguage || i.originalLanguage === code);
  }
  if (f.decade) {
    const r = decadeRange(f.decade);
    out = out.filter((i) => i.year && r.gte && r.lte && i.year >= r.gte.slice(0, 4) && i.year <= r.lte.slice(0, 4));
  }
  if (f.minVote && f.minVote !== "any") out = out.filter((i) => (i.vote ?? 0) >= Number(f.minVote));
  return out;
}

export async function getSimilar(
  type: MediaType,
  id: number,
  filters: SimilarFilters,
): Promise<{ base: TitleLite | null; items: SimilarItem[]; configured: boolean }> {
  if (!live) {
    await ensureSample();
    const { sampleTitles } = await import("./sample");
    const base = sampleTitles.find((t) => t.type === type && t.id === id);
    if (!base) return { base: null, items: [], configured: false };
    return { base, items: sampleSimilar(base, filters), configured: false };
  }

  let base: TitleDetail | null = null;
  try {
    base = await getTitle(type, id);
  } catch {
    base = null;
  }
  if (!base) return { base: null, items: [], configured: true };

  const result = await affinity(type, id, { limit: 48 });
  if (!result) return { base, items: [], configured: true };

  const items = applySimilarFilters(result.items, filters).slice(0, 24);
  return { base, items, configured: true };
}

/* ------------------------------------------------------------------ *
 * Movie Map
 * ------------------------------------------------------------------ */

export async function getMap(
  type: MediaType,
  id: number,
): Promise<{ center: TitleLite; groups: MapGroup[]; configured: boolean } | null> {
  const detail = await getTitle(type, id);
  if (!detail) return null;

  if (!live) {
    const all = sampleLiteCache.length ? sampleLiteCache : await ensureSample();
    const baseTags: string[] = (detail as any)._tags ?? [];
    const group = (label: string, hint: string, f: (t: any) => boolean, n = 8): MapGroup => ({
      id: label.toLowerCase().replace(/\W+/g, "-"),
      label,
      hint,
      items: all.filter((t) => t.id !== detail.id && f(t)).slice(0, n),
    });
    return {
      center: detail,
      configured: false,
      groups: [
        group("Similar stories", "Same emotional shape", (t) => t.genres.filter((g: string) => detail.genres.includes(g)).length >= 2),
        group("Same genre", "Same shelf", (t) => t.genres.some((g: string) => detail.genres.includes(g))),
        group("Same director", "One filmmaker", (t) => (t as any)._dir === detail.director),
        group("Same cast", "Familiar faces", (t) => (detail.cast ?? []).some((c) => ((t as any).cast ?? []).some((x: any) => x.name === c.name))),
        group("Similar themes", "Shared preoccupations", (t) => ((t as any).kw ?? []).some((k: string) => detail.keywords.includes(k))),
        group("Similar tone", "Same temperature", (t) => ((t as any)._tags ?? []).some((x: string) => baseTags.includes(x))),
      ].filter((g) => g.items.length > 0),
    };
  }

  const result = await affinity(type, id, { limit: 48 });
  if (!result) return { center: detail, groups: [], configured: true };
  return { center: detail, groups: result.groups, configured: true };
}

/* ------------------------------------------------------------------ *
 * Pick For Me
 * ------------------------------------------------------------------ */

const MOOD_GENRES: Record<string, number[]> = {
  Happy: [35, 10751, 12],
  Sad: [18, 10749],
  Romantic: [10749, 18],
  Funny: [35],
  Emotional: [18, 10749],
  Exciting: [28, 53, 12],
  Mysterious: [9648, 53],
  Dark: [53, 80, 27],
  "Mind-blowing": [878, 9648, 53],
  Comfort: [35, 10751, 16],
  Adventure: [12, 28, 14],
  Scary: [27, 53],
};

const STORY_GENRES: Record<string, number[]> = {
  "Plot twists": [53, 9648],
  "Mind-bending": [878, 9648],
  "Slow burn": [18, 53],
  Emotional: [18, 10749],
  "Feel-good": [35, 10751],
  Underrated: [],
  "Based on true events": [36, 18],
  "Epic storytelling": [12, 14, 36],
  "Short and entertaining": [35, 28],
};

const PLATFORM_IDS: Record<string, number> = {
  Netflix: 8,
  "Amazon Prime Video": 119,
  JioHotstar: 122,
  SonyLIV: 237,
  ZEE5: 232,
  "Apple TV+": 350,
};

const langCode = (name: string) => LANG_CODE[name] ?? null;

function describeAnswers(a: BuilderAnswers): string[] {
  const reasons: string[] = [];
  if (a.who !== "Just Me") reasons.push(`Works for ${a.who.toLowerCase() === "couple" ? "two" : a.who.toLowerCase()}`);
  if (a.mood) reasons.push(`${a.mood} mood`);
  if (a.genre && a.genre !== "Any genre") reasons.push(`${a.genre} shelf`);
  if (a.story) reasons.push(a.story);
  if (a.period && a.period !== "Any year") reasons.push(a.period);
  if (a.runtime !== "Any runtime") reasons.push(a.runtime.toLowerCase());
  if (a.language && a.language !== "Any language") reasons.push(a.language);
  if (a.platform && a.platform !== "Any platform") reasons.push(`on ${a.platform}`);
  return reasons;
}

export async function pickMovie(answers: BuilderAnswers): Promise<PickResult> {
  const reasons = describeAnswers(answers);
  const relaxed: string[] = [];

  if (!live) {
    await ensureSample();
    const { sampleTitles } = await import("./sample");
    const scored = sampleTitles
      .filter((t) => !answers.exclude.includes(t.id))
      .filter((t) => {
        if (answers.kind === "Movie") return t.type === "movie";
        if (answers.kind === "TV Show") return t.type === "tv";
        if (answers.kind === "Anime") return (t as any)._tags?.includes("anime");
        return true;
      })
      .filter((t) => (answers.genre ? t.genres.some((g) => g.toLowerCase().includes(answers.genre.toLowerCase())) : true))
      .map((t) => {
        const tags: string[] = (t as any)._tags ?? [];
        const moodScore = answers.mood ? (tags.includes(answers.mood.toLowerCase()) ? 3 : 0) : 0;
        const storyScore = answers.story ? (tags.includes(answers.story.toLowerCase().split(" ")[0]) ? 2 : 0) : 0;
        return { t, score: moodScore + storyScore + (t.id % 7) / 10 };
      })
      .sort((a, b) => b.score - a.score);
    const items = scored.slice(0, 5).map((s) => s.t as TitleLite);
    return { items, reasons, relays: [], configured: false, relaxed };
  }

  const kind = answers.kind;
  const types: MediaType[] =
    kind === "TV Show" || kind === "Anime" ? ["tv"] : kind === "Movie" ? ["movie"] : ["movie", "tv"];
  const moodIds = MOOD_GENRES[answers.mood] ?? [];
  const storyIds = STORY_GENRES[answers.story] ?? [];

  const run = async (drop: { dropPlatform?: boolean; dropLanguage?: boolean; dropRuntime?: boolean } = {}) => {
    const rows: { lite: TitleLite; genreIds: number[] }[] = [];
    for (const type of types) {
      const isTv = type === "tv";
      const genreTable = isTv ? GENRES.tv : GENRES.movie;
      const genreKey = answers.genre === "Historical" ? "History" : answers.genre;
      const chosenGenre = answers.genre ? (genreTable as Record<string, number>)[genreKey] : undefined;

      const params: Record<string, string | number> = { page: 1, sort_by: "popularity.desc", "vote_count.gte": 300 };

      if (kind === "Anime") {
        params.with_genres = GENRES.tv.Animation;
        params.with_origin_country = "JP";
      } else if (chosenGenre) {
        params.with_genres = chosenGenre;
      } else {
        const ids = Array.from(new Set([...moodIds, ...storyIds])).filter((g) => !(isTv && g === 10751));
        if (ids.length) params.with_genres = ids.slice(0, 3).join("|");
      }

      const range = decadeRange(answers.period);
      if (range.gte) {
        params[isTv ? "first_air_date.gte" : "primary_release_date.gte"] = range.gte;
        params[isTv ? "first_air_date.lte" : "primary_release_date.lte"] = range.lte!;
      }
      if (!drop.dropRuntime && answers.runtime !== "Any runtime") {
        if (answers.runtime === "Under 90 minutes") params["with_runtime.lte"] = 90;
        if (answers.runtime === "90–120 minutes") {
          params["with_runtime.gte"] = 90;
          params["with_runtime.lte"] = 120;
        }
        if (answers.runtime === "2–3 hours") {
          params["with_runtime.gte"] = 120;
          params["with_runtime.lte"] = 180;
        }
      }
      if (answers.rating === "Highly rated") {
        params["vote_average.gte"] = 7.5;
        params["vote_count.gte"] = 600;
      }
      if (answers.rating === "Above average") {
        params["vote_average.gte"] = 6.8;
        params["vote_count.gte"] = 400;
      }
      if (answers.rating === "Hidden gems") {
        params["vote_count.gte"] = 120;
        params["vote_count.lte"] = 1800;
        params["vote_average.gte"] = 7;
      }
      if (answers.awardWinning) {
        params["vote_count.gte"] = 1000;
        params["vote_average.gte"] = 7.2;
      }
      if (["Mind-blowing", "Mysterious", "Dark"].includes(answers.mood) || ["Mind-bending", "Plot twists"].includes(answers.story)) {
        params["vote_count.gte"] = Math.max(Number(params["vote_count.gte"] ?? 0), 900);
        params["vote_average.gte"] = Math.max(Number(params["vote_average.gte"] ?? 0), 7);
      }
      if (["Highly rated", "Hidden gems"].includes(answers.rating) || answers.awardWinning) {
        params.sort_by = "vote_average.desc";
      }
      if (!drop.dropLanguage && answers.language !== "Any language" && langCode(answers.language)) {
        params.with_original_language = langCode(answers.language)!;
      }
      if (!drop.dropPlatform && answers.platform !== "Any platform" && PLATFORM_IDS[answers.platform]) {
        params.with_watch_providers = PLATFORM_IDS[answers.platform];
        params.watch_region = REGION;
        params.with_watch_monetization_types = "flatrate";
      }

      const res = await safe(tmdb<any>(`/discover/${type}`, params, 60), { results: [] });
      for (const r of res.results ?? []) {
        if (answers.exclude.includes(r.id)) continue;
        rows.push({ lite: toLite(r, isTv ? "tv" : "movie"), genreIds: Array.isArray(r.genre_ids) ? r.genre_ids : [] });
      }
    }
    return rows;
  };

  /**
   * TMDB answers in popularity order, which is why a "slow-burn mystery" used to
   * return whatever was trending. Rank the page by how many of the chosen
   * signals a title actually satisfies, then let quality settle the tie.
   */
  const chosenGenreId = (() => {
    if (!answers.genre) return undefined;
    const key = answers.genre === "Historical" ? "History" : answers.genre;
    return (GENRES.movie as Record<string, number>)[key] ?? (GENRES.tv as Record<string, number>)[key];
  })();

  const rank = (rows: { lite: TitleLite; genreIds: number[] }[]) =>
    rows
      .map((row) => {
        const hits =
          (chosenGenreId && row.genreIds.includes(chosenGenreId) ? 4 : 0) +
          row.genreIds.filter((g) => moodIds.includes(g)).length * 1.4 +
          row.genreIds.filter((g) => storyIds.includes(g)).length * 1.4;
        const vote = row.lite.vote ?? 0;
        const confidence = Math.min(1, (row.lite.votes ?? 0) / 3000);
        return { lite: row.lite, score: hits + Math.max(0, vote - 6) * 0.9 + confidence };
      })
      .sort((a, b) => b.score - a.score);

  let rows = await run({});
  if (!rows.length) {
    relaxed.push("streaming platform");
    rows = await run({ dropPlatform: true });
  }
  if (!rows.length) {
    relaxed.push("language");
    rows = await run({ dropPlatform: true, dropLanguage: true });
  }
  if (!rows.length) {
    relaxed.push("runtime");
    rows = await run({ dropPlatform: true, dropLanguage: true, dropRuntime: true });
  }

  const seen = new Set<number>();
  const ranked = rank(rows).filter((r) => (seen.has(r.lite.id) ? false : (seen.add(r.lite.id), true)));
  const pool = ranked.map((r) => r.lite);
  const head = pool.slice(0, 5);
  const offset = answers.seed && head.length ? answers.seed % head.length : 0;
  const rotated = [...head.slice(offset), ...head.slice(0, offset), ...pool.slice(5)].slice(0, 5);

  return { items: rotated, reasons, relays: [], configured: true, relaxed };

}
