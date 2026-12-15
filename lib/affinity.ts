import "server-only";

import type { MediaType, SimilarItem, TitleLite } from "./types";
import { dedupe, GENRE_NAME, GENRES, tmdb, toLite } from "./tmdb";

type Raw = Record<string, any>;

/* ------------------------------------------------------------------ *
 * What a title actually is
 * ------------------------------------------------------------------ */

export type TitleVector = {
  type: MediaType;
  id: number;
  title: string;
  year: number | null;
  genres: string[];
  genreIds: number[];
  keywords: { id: number; name: string }[];
  director: { id: number; name: string } | null;
  cast: { id: number; name: string }[];
  collectionId: number | null;
  vote: number | null;
  votes: number;
  language: string | null;
};

const yearOf = (date: string | null | undefined) => (date ? Number(date.slice(0, 4)) || null : null);

/** Credits/keywords for one title, fetched once and cached for an hour. */
export async function titleVector(type: MediaType, id: number): Promise<TitleVector | null> {
  const detail = await tmdb<Raw>(`/${type}/${id}`, { append_to_response: "credits,keywords" }, 60 * 60).catch(() => null);
  if (!detail) return null;

  const keywords: { id: number; name: string }[] =
    (type === "movie" ? detail?.keywords?.keywords : detail?.keywords?.results) ??
    detail?.keywords?.keywords ??
    detail?.keywords?.results ??
    [];

  const crew: Raw[] = detail?.credits?.crew ?? [];
  const directorRaw =
    type === "movie"
      ? crew.find((c) => c.job === "Director")
      : (detail?.created_by ?? [])[0] ??
        crew.find((c) => ["Creator", "Director", "Showrunner"].includes(c.job)) ??
        null;

  const cast: { id: number; name: string }[] = (detail?.credits?.cast ?? [])
    .slice(0, 6)
    .map((c: Raw) => ({ id: c.id, name: c.name }));

  const genres: string[] = (detail?.genres ?? []).map((g: Raw) => g.name as string);

  return {
    type,
    id,
    title: detail.title ?? detail.name ?? "Untitled",
    year: yearOf(detail.release_date ?? detail.first_air_date),
    genres,
    genreIds: (detail?.genres ?? []).map((g: Raw) => g.id as number),
    keywords: keywords.slice(0, 40),
    director: directorRaw ? { id: directorRaw.id, name: directorRaw.name } : null,
    cast,
    collectionId: detail?.belongs_to_collection?.id ?? null,
    vote: typeof detail?.vote_average === "number" && detail.vote_average > 0 ? detail.vote_average : null,
    votes: detail?.vote_count ?? 0,
    language: detail?.original_language ?? null,
  };
}

/* ------------------------------------------------------------------ *
 * Candidate gathering
 * ------------------------------------------------------------------ */

type Candidate = {
  lite: TitleLite;
  /** Why this candidate entered the pool, and how strong that reason is. */
  signals: { reason: string; weight: number; strong: boolean }[];
  keywordHits: number;
  castHits: string[];
  collection: boolean;
};

const safe = async <T,>(p: Promise<T>, fallback: T): Promise<T> => {
  try {
    return await p;
  } catch {
    return fallback;
  }
};

const results = async (path: string, params: Record<string, string | number>, fallback: Raw[] = []): Promise<Raw[]> =>
  (await safe(tmdb<Raw>(path, params), { results: fallback })).results ?? fallback;

const asLite = (r: Raw, type: MediaType): TitleLite => toLite(r, r.media_type === "tv" || r.media_type === "movie" ? r.media_type : type);

const genreNamesOf = (r: Raw, type: MediaType): string[] => {
  if (Array.isArray(r.genres)) return r.genres.map((g: Raw) => g.name);
  const table = type === "tv" ? GENRES.tv : GENRES.movie;
  const owned = new Set<number>(Object.values(table));
  return (r.genre_ids ?? [])
    .filter((id: number) => owned.has(id))
    .map((id: number) => GENRE_NAME.get(id))
    .filter((n: string | undefined): n is string => Boolean(n));
};

const decade = (year: number | null) => (year ? Math.floor(year / 10) * 10 : null);

/** The real keyword ids of a candidate, used to verify a claimed theme match. */
async function keywordIdsOf(type: MediaType, id: number): Promise<Set<number>> {
  // A week, not an hour: this check runs for up to 36 candidates on one map
  // or blend request. The reply is kept in the edge cache, not in KV.
  const res = await safe(tmdb<Raw>(`/${type}/${id}/keywords`, {}, 60 * 60 * 24 * 7), { keywords: [], results: [] });
  const list: Raw[] = res.keywords ?? res.results ?? [];
  return new Set(list.map((k: Raw) => k.id as number));
}

function quality(vote: number | null, votes: number): number {
  if (!vote) return 0;
  const score = Math.max(0, Math.min(1, (vote - 6) / 3)); // 6.0 → 0, 9.0 → 1
  const confidence = Math.min(1, votes / 4000);
  return score * 2 + confidence * 0.6;
}

/* ------------------------------------------------------------------ *
 * The engine
 * ------------------------------------------------------------------ */

export type AffinityItem = SimilarItem & {
  /** "signal" = shares a concrete thing (theme, filmmaker, face, series). "shelf" = genre/era neighbour only. */
  tier: "signal" | "shelf";
};

export type AffinityOptions = {
  limit?: number;
  /** Keep only one entry per reason (used by the map's groups). */
  minScore?: number;
};

export type AffinityResult = {
  vector: TitleVector;
  items: AffinityItem[];
  groups: {
    id: string;
    label: string;
    hint: string;
    items: AffinityItem[];
  }[];
  poolSize: number;
};

/**
 * Ranks the neighbourhood of a title.
 *
 * Every candidate must share something concrete with the seed — a keyword, the
 * filmmaker, a face, the collection, or at least two genres on a well-reviewed
 * title. TMDB's own "recommendations"/"similar" lists are only used as a weak
 * hint; they never promote a title on their own.
 */
export async function affinity(type: MediaType, id: number, options: AffinityOptions = {}): Promise<AffinityResult | null> {
  const vector = await titleVector(type, id);
  if (!vector) return null;

  const kwIds = vector.keywords.slice(0, 40).map((k) => k.id);
  const kwName = new Map(vector.keywords.map((k) => [k.id, k.name]));
  const kwKey = kwIds.slice(0, 2).join(",");
  const kwLoose = kwIds.slice(0, 1).join(",");
  const genreIdList = vector.genreIds.slice(0, 2);

  const candidates = new Map<string, Candidate>();

  const remember = (
    raw: Raw,
    signal: { reason: string; weight: number; strong: boolean },
    extra: Partial<Pick<Candidate, "keywordHits" | "collection">> = {},
  ) => {
    if (!raw?.id || raw.id === id) return;
    const lite = asLite(raw, type);
    if (lite.type !== type) return;
    if (normalise(lite.title) === normalise(vector.title)) return;

    const key = `${lite.type}:${lite.id}`;
    const existing = candidates.get(key);
    const genres = genreNamesOf(raw, type);
    if (genres.length) lite.genres = genres;

    if (!existing) {
      candidates.set(key, {
        lite,
        signals: [signal],
        keywordHits: extra.keywordHits ?? 0,
        castHits: signal.reason.startsWith("With ") ? [signal.reason.slice(5)] : [],
        collection: extra.collection ?? false,
      });
      return;
    }
    existing.signals.push(signal);
    existing.keywordHits = Math.max(existing.keywordHits, extra.keywordHits ?? 0);
    existing.collection = existing.collection || Boolean(extra.collection);
    if (signal.reason.startsWith("With ") && !existing.castHits.includes(signal.reason.slice(5))) {
      existing.castHits.push(signal.reason.slice(5));
    }
    if (!existing.lite.genres.length) existing.lite.genres = genres;
  };

  const poolRequests: Promise<void>[] = [];

  // 1. Shared keywords — the strongest taste signal TMDB exposes.
  if (kwKey) {
    poolRequests.push(
      results(`/discover/${type}`, {
        with_keywords: kwKey,
        sort_by: "vote_count.desc",
        "vote_count.gte": 200,
        page: 1,
      }).then((rows) =>
        rows.forEach((row) =>
          remember(
            row,
            {
              reason: `Shares the themes ${vector.keywords
                .slice(0, 2)
                .map((k) => k.name)
                .join(" · ")}`,
              weight: 3.2,
              strong: true,
            },
            { keywordHits: 2 },
          ),
        ),
      ),
    );
  }
  if (kwLoose) {
    poolRequests.push(
      results(`/discover/${type}`, {
        with_keywords: kwLoose,
        sort_by: "vote_average.desc",
        "vote_count.gte": 250,
        page: 1,
      }).then((rows) =>
        rows.forEach((row) =>
          remember(
            row,
            { reason: `Shares the theme ${kwName.get(Number(kwLoose)) ?? "of your pick"}`, weight: 1.6, strong: true },
            { keywordHits: 1 },
          ),
        ),
      ),
    );
  }

  const kwThird = kwIds.slice(2, 4).join(",");
  if (kwThird) {
    poolRequests.push(
      results(`/discover/${type}`, {
        with_keywords: kwThird,
        sort_by: "vote_count.desc",
        "vote_count.gte": 100,
        page: 1,
      }).then((rows) => rows.forEach((row) => remember(row, { reason: "Related themes", weight: 0.8, strong: false }))),
    );
  }

  // 2. Same filmmaker.
  if (vector.director) {
    poolRequests.push(
      safe(tmdb<Raw>(`/person/${vector.director.id}/combined_credits`), { crew: [] }).then((credits) => {
        const works = (credits.crew ?? []).filter(
          (c: Raw) =>
            (c.media_type === type || !c.media_type) &&
            c.id !== id &&
            (type === "movie" ? c.job === "Director" : ["Creator", "Director", "Writer"].includes(c.job)),
        );
        for (const work of works.slice(0, 20)) {
          remember(work, { reason: `Same filmmaker: ${vector.director!.name}`, weight: 4.5, strong: true });
        }
      }),
    );
  }

  // 3. Familiar faces (top four billed only — a bit-part is not a connection).
  for (const member of vector.cast.slice(0, 4)) {
    poolRequests.push(
      safe(tmdb<Raw>(`/person/${member.id}/combined_credits`), { cast: [] }).then((credits) => {
        const works = (credits.cast ?? [])
          .filter((c: Raw) => (c.media_type === type || !c.media_type) && c.id !== id)
          .sort((a: Raw, b: Raw) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
          .slice(0, 12);
        for (const work of works) {
          remember(work, { reason: `With ${member.name}`, weight: 1.1, strong: true });
        }
      }),
    );
  }

  // 4. Same collection / franchise.
  if (vector.collectionId) {
    poolRequests.push(
      safe(tmdb<Raw>(`/collection/${vector.collectionId}`), { parts: [] }).then((collection) => {
        for (const part of collection.parts ?? []) {
          if (part.id === id) continue;
          remember(part, { reason: "Same series", weight: 6, strong: true }, { collection: true });
        }
      }),
    );
  }

  // 5. Same genre shelf, but only well-reviewed titles in BOTH of the seed's genres.
  if (genreIdList.length) {
    poolRequests.push(
      results(`/discover/${type}`, {
        with_genres: genreIdList.join(","),
        sort_by: "vote_average.desc",
        "vote_count.gte": 1200,
        "vote_average.gte": 7,
        page: 1,
      }).then((rows) =>
        rows.forEach((row) => remember(row, { reason: `Same shelf: ${vector.genres.slice(0, 2).join(" · ")}`, weight: 0.8, strong: false })),
      ),
    );
  }

  // 6. TMDB's own pairing lists — weak hints, never enough on their own.
  poolRequests.push(
    results(`/${type}/${id}/recommendations`, {}).then((rows) =>
      rows.forEach((row) => remember(row, { reason: "Fans pair these", weight: 0.7, strong: false })),
    ),
    results(`/${type}/${id}/similar`, {}).then((rows) =>
      rows.forEach((row) => remember(row, { reason: "Fans pair these", weight: 0.4, strong: false })),
    ),
  );

  await Promise.all(poolRequests);

  /* ------------------------------------------------------------------ *
   * Verify the shared themes
   *
   * A pool only tells us that a title matched SOME keyword query. Before a
   * candidate is allowed to claim "shares the themes", fetch its real keywords
   * and count the actual overlap — that is what stops a single generic tag
   * ("spacecraft") from pulling in every space blockbuster ever made.
   * ------------------------------------------------------------------ */

  const seedDecade = decade(vector.year);
  const seedKeywordIds = new Set(vector.keywords.map((k) => k.id));
  const seedKeywordName = new Map(vector.keywords.map((k) => [k.id, k.name]));

  type Draft = {
    candidate: Candidate;
    base: number;
    sharedGenres: string[];
    director: boolean;
    collection: boolean;
    castNames: string[];
  };

  const drafts: Draft[] = [];
  for (const candidate of candidates.values()) {
    const lite = candidate.lite;
    const sharedGenres = lite.genres.filter((g) => vector.genres.includes(g));
    const director = candidate.signals.some((s) => s.reason.startsWith("Same filmmaker"));
    const collection = candidate.collection;
    const castNames = candidate.castHits;

    if (!sharedGenres.length && !director && !collection && !castNames.length) continue;

    let base = 0;
    if (collection) base += 8;
    if (director) base += 7;
    base += Math.min(castNames.length, 3) * 0.8;
    base += Math.min(sharedGenres.length, 3) * 1.2;

    const candidateDecade = decade(Number((lite.year ?? "0").slice(0, 4)) || null);
    if (seedDecade && candidateDecade !== null) {
      if (candidateDecade === seedDecade) base += 0.9;
      else if (Math.abs(candidateDecade - seedDecade) <= 10) base += 0.35;
    }
    base += quality(lite.vote, lite.votes);
    if (vector.language && lite.originalLanguage === vector.language) base += 0.25;
    base += Math.min(0.5, (lite.popularity ?? 0) / 400);

    drafts.push({ candidate, base, sharedGenres, director, collection, castNames });
  }

  drafts.sort((a, b) => b.base - a.base);
  const examined = drafts.slice(0, 36);

  const keywordSets = await Promise.all(
    examined.map((d) => keywordIdsOf(d.candidate.lite.type, d.candidate.lite.id)),
  );

  const scored: AffinityItem[] = [];

  examined.forEach((draft, index) => {
    const { candidate, base, sharedGenres, director, collection, castNames } = draft;
    const lite = candidate.lite;
    const sharedKeywordIds = Array.from(keywordSets[index]).filter((k) => seedKeywordIds.has(k));
    const themeNames = sharedKeywordIds.map((k) => seedKeywordName.get(k)!).slice(0, 3);
    const k = sharedKeywordIds.length;

    // No real overlap and no human connection: it is only a genre neighbour.
    if (k === 0 && !director && !collection && !castNames.length) return;

    // Unreleased or barely-seen titles cannot be judged yet.
    if (lite.votes < 50) return;

    // A co-star is a real link, but only inside a shared register.
    const strong = k >= 2 || director || collection || (castNames.length > 0 && sharedGenres.length >= 1);
    if (!strong && sharedGenres.length < 2) return;
    if (!strong && ((lite.vote ?? 0) < 7 || lite.votes < 1200)) return;
    if (!director && !collection && castNames.length > 0 && (lite.vote ?? 0) < 6.5) return;

    let score = base;
    if (k >= 3) score += 2.2;
    else if (k === 2) score += 1.4;
    else if (k === 1) score += 0.5;
    else score -= 1.5;

    // A one-word theme match on its own is a hint, not a connection.
    if (k === 1 && !director && !collection && !castNames.length) score -= 0.6;

    // A huge mainstream title matched by generic tags ("space travel", "father
    // daughter relationship") is a coincidence, not a recommendation.
    if (!director && !collection && !castNames.length && lite.votes >= 15000) score -= 1.2;

    // Sharing one co-star is the weakest link there is; it may appear in the
    // "familiar faces" group, but it must not outrank real neighbours.
    if (!director && !collection && castNames.length > 0 && k === 0) score -= 1;

    const reasons: string[] = [];
    if (collection) reasons.push("Same series");
    if (director) reasons.push(`Same filmmaker: ${vector.director?.name}`);
    if (k > 0) {
      const shown = themeNames.slice(0, 3).join(", ");
      reasons.push(
        k > 1 ? `Shares ${k} themes: ${shown}${k > 3 ? ` +${k - 3}` : ""}` : `Shares the theme ${themeNames[0]}`,
      );
    }
    if (castNames.length) reasons.push(`With ${castNames[0]}`);
    if (!reasons.length) reasons.push(`Same shelf: ${sharedGenres.slice(0, 2).join(" · ")}`);

    scored.push({
      ...lite,
      why: Array.from(new Set(reasons)).slice(0, 3),
      score: Number(score.toFixed(2)),
      tier: strong || k >= 2 ? "signal" : "shelf",
    });
  });

  const ranked = dedupe(scored as unknown as TitleLite[])
    .map((item) => item as AffinityItem)
    .filter((item) => item.score >= (options.minScore ?? 2))
    .sort((a, b) => b.score - a.score);

  // Spread the list across reasons: a filmmaker's whole filmography is accurate
  // but useless as a discovery page, so no single bucket may dominate.
  const bucketOf = (item: AffinityItem) => {
    const first = item.why[0] ?? "";
    if (first === "Same series") return "series";
    if (first.startsWith("Same filmmaker")) return "director";
    if (first.startsWith("Shares")) return "themes";
    if (first.startsWith("With ")) return "cast";
    return "shelf";
  };
  // After three entries from the same bucket each further one is pushed down a
  // notch, so a filmography can't fill the list — but a 9.9 never drops below a
  // 2.6 co-star coincidence either.
  const PRINTED_PER_BUCKET = 3;
  const PENALTY: Record<string, number> = { director: 1.2, series: 1.2, themes: 0.8, cast: 1.4, shelf: 0.6 };
  const seenBucket = new Map<string, number>();
  const adjusted = ranked.map((item) => {
    const bucket = bucketOf(item);
    const position = seenBucket.get(bucket) ?? 0;
    seenBucket.set(bucket, position + 1);
    const over = Math.max(0, position + 1 - PRINTED_PER_BUCKET);
    return over ? { ...item, score: Number((item.score - over * (PENALTY[bucket] ?? 1)).toFixed(2)) } : item;
  });
  adjusted.sort((a, b) => b.score - a.score);

  const signals = adjusted.filter((i) => i.tier === "signal");
  const shelf = adjusted.filter((i) => i.tier === "shelf");

  // Genre-only neighbours are a last resort, never the headline.
  const items = (signals.length >= 8 ? signals : [...signals, ...shelf.slice(0, Math.max(0, 12 - signals.length))])
    .slice(0, options.limit ?? 24);

  return { vector, items, groups: buildGroups(vector, items), poolSize: candidates.size };
}

/* ------------------------------------------------------------------ *
 * Groups for the Movie Map — each edge has a named reason
 * ------------------------------------------------------------------ */

const uniqueByKey = (items: AffinityItem[]) => {
  const seen = new Set<string>();
  return items.filter((i) => {
    const key = `${i.type}:${i.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

function buildGroups(vector: TitleVector, items: AffinityItem[]) {
  const used = new Set<string>();
  const claim = (item: AffinityItem) => {
    const key = `${item.type}:${item.id}`;
    if (used.has(key)) return false;
    used.add(key);
    return true;
  };

  const themes = uniqueByKey(items.filter((i) => i.why.some((w) => w.startsWith("Shares")))).filter(claim).slice(0, 8);
  const filmmaker = uniqueByKey(items.filter((i) => i.why.some((w) => w.startsWith("Same filmmaker")))).filter(claim).slice(0, 8);
  const series = uniqueByKey(items.filter((i) => i.why.includes("Same series"))).filter(claim).slice(0, 8);
  const faces = uniqueByKey(items.filter((i) => i.why.some((w) => w.startsWith("With ")))).filter(claim).slice(0, 8);
  const kindred = items.filter((i) => i.tier === "signal" && claim(i)).slice(0, 8);

  return [
    {
      id: "shared-themes",
      label: "Shared themes",
      hint: vector.keywords.slice(0, 3).map((k) => k.name).join(" · ") || "Same preoccupations",
      items: themes,
    },
    {
      id: "same-filmmaker",
      label: "Same filmmaker",
      hint: vector.director ? `More from ${vector.director.name}` : "One filmmaker",
      items: filmmaker,
    },
    {
      id: "same-series",
      label: "Same series",
      hint: "Same universe, continuing story",
      items: series,
    },
    {
      id: "same-cast",
      label: "Familiar faces",
      hint: vector.cast[0] ? `Faces from ${vector.cast[0].name}'s orbit` : "Same cast",
      items: faces,
    },
    {
      id: "kindred",
      label: "Kindred picks",
      hint: "Closest overall match, not already grouped",
      items: kindred,
    },
  ].filter((g) => g.items.length > 0);
}

/* ------------------------------------------------------------------ *
 * Blend two taste profiles
 * ------------------------------------------------------------------ */

export type BlendSeed = { type: MediaType; id: number; title: string };

export type BlendInput = {
  nameA?: string;
  nameB?: string;
  genresA: string[];
  genresB: string[];
  lovedA: BlendSeed[];
  lovedB: BlendSeed[];
};

export type BlendResult = {
  items: AffinityItem[];
  poolSize: number;
  fromA: number;
  fromB: number;
  /** 0–1: how strongly the recommended titles are supported by both people. */
  confidence: number;
};

/** Chips use everyday film language; TMDB names one genre differently. */
const GENRE_ALIAS: Record<string, string> = { Historical: "History" };
/** Television folds two chips into one shelf. */
const TV_ALIAS: Record<string, string> = {
  Action: "Action & Adventure",
  Adventure: "Action & Adventure",
  "Science Fiction": "Sci-Fi & Fantasy",
  Fantasy: "Sci-Fi & Fantasy",
};
const GENRE_FAMILY: Record<string, string[]> = {
  "Sci-Fi & Fantasy": ["Science Fiction", "Fantasy"],
  "Action & Adventure": ["Action", "Adventure"],
};

const canonGenre = (g: string) => GENRE_ALIAS[g] ?? g;

/** True when a shelf name on a title answers one of the chosen chips. */
const genreMatches = (candidate: string, chosen: Set<string>): boolean => {
  const name = canonGenre(candidate);
  if (chosen.has(name)) return true;
  const family = GENRE_FAMILY[name];
  return family ? family.some((f) => chosen.has(f)) : false;
};

const genreIdFor = (type: MediaType, name: string): number | undefined => {
  const table = GENRES[type] as Record<string, number>;
  return table[name] ?? (TV_ALIAS[name] ? table[TV_ALIAS[name]] : undefined);
};

/**
 * A blend only surfaces a title when BOTH people have a reason to watch it:
 * it sits in the orbit of something they love, or on a shelf they chose.
 *
 * Four kinds of proof count, and a title that one side cannot back is dropped:
 * a loved film's neighbourhood, a shared genre, one side's genre shelf when the
 * shared chips already prove the other side, and the score of the title itself.
 */
export async function blendTaste(input: BlendInput): Promise<BlendResult> {
  const namesA = new Set(input.genresA.map(canonGenre));
  const namesB = new Set(input.genresB.map(canonGenre));
  /** Shelves of the films each side loves, used when that side picked no chips. */
  const derivedA = new Set<string>();
  const derivedB = new Set<string>();

  const seeds = new Set([...input.lovedA, ...input.lovedB].map((s) => `${s.type}:${s.id}`));
  const candidates = new Map<string, { item: AffinityItem; a: number; b: number }>();

  const gather = async (loved: BlendSeed[], side: "a" | "b") => {
    const neighbourhoods = await Promise.all(loved.map((seed) => affinity(seed.type, seed.id, { limit: 16 })));
    neighbourhoods.forEach((hood, index) => {
      if (!hood) return;
      const seed = loved[index];
      hood.vector.genres.forEach((g) => (side === "a" ? derivedA : derivedB).add(canonGenre(g)));
      for (const item of hood.items) {
        const key = `${item.type}:${item.id}`;
        if (seeds.has(key)) continue;
        const entry = candidates.get(key) ?? { item, a: 0, b: 0 };
        entry[side] = Math.max(entry[side], item.score);
        entry.item = {
          ...entry.item,
          why: Array.from(new Set([...entry.item.why, ...item.why.slice(0, 1), `In ${seed.title}'s orbit`])).slice(0, 4),
        };
        candidates.set(key, entry);
      }
    });
  };

  // The genre shelf: without it a blend of chips alone had no rows to rank, and
  // with it a chip both people picked can carry a title on its own.
  const shelfOf = async (type: MediaType, names: string[], side: "a" | "b" | "both") => {
    const ids = names.map((n) => genreIdFor(type, n)).filter((n): n is number => typeof n === "number");
    if (!ids.length) return;
    const today = new Date().toISOString().slice(0, 10);
    const rows = await results(`/discover/${type}`, {
      with_genres: ids.join(","),
      // Popularity, not the rating average: a 9.4 nobody has seen is not a
      // better pick than a well-known title both people can actually watch.
      sort_by: "popularity.desc",
      "vote_count.gte": 800,
      "vote_average.gte": 6.8,
      ...(type === "movie" ? { "primary_release_date.lte": today } : { "first_air_date.lte": today }),
      page: 1,
    }).catch(() => [] as Raw[]);

    for (const row of rows) {
      if (!row?.id) continue;
      const lite = asLite(row, type);
      const key = `${lite.type}:${lite.id}`;
      if (seeds.has(key)) continue;
      const entry = candidates.get(key) ?? { item: { ...lite, why: [] as string[], score: 0, tier: "shelf" as const }, a: 0, b: 0 };
      if (side === "a" || side === "both") entry.a = Math.max(entry.a, 1.4);
      if (side === "b" || side === "both") entry.b = Math.max(entry.b, 1.4);
      candidates.set(key, entry);
    }
  };

  await Promise.all([gather(input.lovedA, "a"), gather(input.lovedB, "b")]);

  // A side that picked no chips still has a taste: the shelves of its films.
  if (!namesA.size) derivedA.forEach((g) => namesA.add(g));
  if (!namesB.size) derivedB.forEach((g) => namesB.add(g));

  const sharedNames = [...namesA].filter((g) => namesB.has(g));
  const onlyA = [...namesA].filter((g) => !namesB.has(g));
  const onlyB = [...namesB].filter((g) => !namesA.has(g));

  // Keep to the kinds of title they actually love: a pair of film lovers should
  // not be blended into a series, and a series pair stays on television.
  const lovedTypes = new Set<MediaType>([...input.lovedA, ...input.lovedB].map((s) => s.type));
  const shelfTypes: MediaType[] = lovedTypes.size ? [...lovedTypes] : ["movie", "tv"];

  await Promise.all(
    shelfTypes.flatMap((type) => [
      sharedNames.length ? shelfOf(type, sharedNames, "both") : Promise.resolve(),
      onlyA.length ? shelfOf(type, onlyA, "a") : Promise.resolve(),
      onlyB.length ? shelfOf(type, onlyB, "b") : Promise.resolve(),
    ]),
  );

  const scored: AffinityItem[] = [];
  for (const { item, a, b } of candidates.values()) {
    const hitsA = item.genres.filter((g) => genreMatches(g, namesA));
    const hitsB = item.genres.filter((g) => genreMatches(g, namesB));
    const shared = hitsA.filter((g) => hitsB.some((other) => canonGenre(other) === canonGenre(g)));

    // A side with chips must find the title on one of them, or in a loved
    // film's orbit. A side with no chips at all sets no condition.
    const supportA = a > 0 || hitsA.length > 0 || namesA.size === 0;
    const supportB = b > 0 || hitsB.length > 0 || namesB.size === 0;
    if (!supportA || !supportB) continue;

    // A title nobody proved is not a blend of anything.
    if (a <= 0 && b <= 0 && !hitsA.length && !hitsB.length) continue;

    const orbit = Math.min(a, 14) * 0.5 + Math.min(b, 14) * 0.5;
    // Both orbits is the strongest proof there is: two films point here.
    const bridge = a > 0 && b > 0 ? 3.5 : 0;
    const score =
      orbit +
      bridge +
      shared.length * 2.6 +
      Math.min(hitsA.length, 3) * 0.7 +
      Math.min(hitsB.length, 3) * 0.7 +
      quality(item.vote, item.votes);

    const why = [...item.why];
    if (shared.length) why.unshift(`Lands in both your ${shared.slice(0, 2).join(" / ")} taste`);
    else if (hitsA.length && hitsB.length) why.unshift("Bridges both your shelves");
    else if (hitsA.length) why.unshift(`Your ${hitsA[0]} shelf`);
    else if (hitsB.length) why.unshift(`Their ${hitsB[0]} shelf`);

    scored.push({ ...item, why: Array.from(new Set(why)).slice(0, 3), score: Number(score.toFixed(2)) });
  }

  const items = scored
    .filter((i) => i.score >= 3.5)
    .sort((x, y) => y.score - x.score)
    .slice(0, 12);

  const top = items.slice(0, 5);
  const confidence = top.length
    ? Math.min(1, top.reduce((sum, item) => sum + item.score, 0) / top.length / 15)
    : 0;

  return {
    items,
    poolSize: candidates.size,
    fromA: input.lovedA.length,
    fromB: input.lovedB.length,
    confidence: Number(confidence.toFixed(3)),
  };
}

const normalise = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
