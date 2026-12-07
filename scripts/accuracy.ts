/**
 * Accuracy checks for the recommendation surface.
 *
 *   bun --conditions=react-server scripts/accuracy.ts
 *
 * The engine is judged on whether every recommendation has a concrete reason to
 * exist (shared theme, filmmaker, face, series) or at least two shared genres on
 * a well-reviewed title — not on whether TMDB's popularity list looks plausible.
 */

import { readFileSync } from "node:fs";

try {
  const raw = readFileSync(".env.local", "utf8");
  for (const line of raw.split("\n")) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
} catch {
  /* no env file: the run will report sample mode */
}

const { affinity } = await import("../lib/affinity");
const { getMap, getSimilar, moodMatch, pickMovie } = await import("../lib/data");

type Failure = { check: string; detail: string };
const failures: Failure[] = [];
const rows: string[] = [];

const fail = (check: string, detail: string) => failures.push({ check, detail });
const pct = (n: number) => `${Math.round(n * 100)}%`;

const SEEDS = [
  { type: "movie" as const, id: 157336, title: "Interstellar" },
  { type: "movie" as const, id: 496243, title: "Parasite" },
  { type: "movie" as const, id: 27205, title: "Inception" },
  { type: "movie" as const, id: 129, title: "Spirited Away" },
  { type: "tv" as const, id: 1396, title: "Breaking Bad" },
];

/** Human-checked neighbours: a trustworthy engine should surface at least two. */
const EXPECTED: Record<string, string[]> = {
  Interstellar: ["The Martian", "Arrival", "Inception", "2001: A Space Odyssey", "Contact", "Oppenheimer"],
  Parasite: ["Memories of Murder", "Snowpiercer", "The Host", "Barking Dogs Never Bite", "Mother"],
  Inception: ["Tenet", "Interstellar", "Memento", "The Prestige", "Batman Begins", "Dunkirk"],
  "Spirited Away": ["Howl's Moving Castle", "Ponyo", "Princess Mononoke", "Kiki's Delivery Service", "My Neighbor Totoro"],
  "Breaking Bad": ["Better Call Saul", "El Camino: A Breaking Bad Movie", "The X-Files", "Pluribus"],
};

if (!process.env.TMDB_API_KEY && !process.env.TMDB_ACCESS_TOKEN) {
  console.log("TMDB is not configured — accuracy checks need live data. Add TMDB_API_KEY to .env.local.");
  process.exit(2);
}

/* ------------------------------------------------------------------ *
 * 1. Affinity quality (Movies Like + the map's backbone)
 * ------------------------------------------------------------------ */

for (const seed of SEEDS) {
  const start = Date.now();
  const result = await affinity(seed.type, seed.id, { limit: 24 });
  if (!result) {
    fail(`${seed.title} affinity`, "no result");
    continue;
  }
  const top = result.items.slice(0, 10);
  if (!top.length) {
    fail(`${seed.title} affinity`, "empty result set");
    continue;
  }

  if (result.items.some((i) => i.id === seed.id)) fail(`${seed.title} affinity`, "seed included in its own results");

  const keys = new Set<string>();
  for (const item of result.items) {
    const key = `${item.type}:${item.id}`;
    if (keys.has(key)) fail(`${seed.title} affinity`, `duplicate ${item.title}`);
    keys.add(key);
  }

  const withSignal = top.filter((i) => i.tier === "signal");
  const signalShare = withSignal.length / top.length;
  const genreOnly = top.filter((i) => i.tier === "shelf");
  const unrelated = top.filter(
    (i) => i.tier === "shelf" && i.genres.filter((g) => result.vector.genres.includes(g)).length < 2,
  );

  if (signalShare < 0.7) fail(`${seed.title} affinity`, `only ${pct(signalShare)} of the top 10 share a concrete signal`);
  if (unrelated.length) fail(`${seed.title} affinity`, `${unrelated.length} genre-only pick(s) with fewer than two shared genres`);
  if (genreOnly.some((i) => (i.vote ?? 0) < 7)) fail(`${seed.title} affinity`, "a shelf-only pick is below 7.0");
  const expected = EXPECTED[seed.title] ?? [];
  const hits = top.filter((i) => expected.includes(i.title));
  if (expected.length && hits.length < 2) {
    fail(`${seed.title} affinity`, `found ${hits.length} expected neighbour(s): ${hits.map((h) => h.title).join(", ") || "none"}`);
  }
  if (top.some((i) => i.why.length === 0)) fail(`${seed.title} affinity`, "an item has no stated reason");
  if (top.some((i) => i.tier === "signal" && i.why.every((w) => w.startsWith("Same shelf")))) {
    fail(`${seed.title} affinity`, "a signal-tier item only states a genre shelf");
  }

  rows.push(
    `${seed.title.padEnd(15)} ${pct(signalShare).padStart(4)} signal · ${hits.length}/${expected.length} known · ${String(result.poolSize).padStart(4)} candidates · ${Date.now() - start}ms  → ${top
      .slice(0, 4)
      .map((i) => i.title)
      .join(", ")}`,
  );
}

/* ------------------------------------------------------------------ *
 * 2. Movies Like returns the same quality through the API shape
 * ------------------------------------------------------------------ */

{
  const similar = await getSimilar("movie", 157336, {});
  if (!similar.items.length) fail("Movies Like", "empty response for Interstellar");
  const weak = similar.items.filter((i) => !i.why?.length);
  if (weak.length) fail("Movies Like", `${weak.length} items without a reason`);
  if (similar.items.some((i) => i.id === 157336)) fail("Movies Like", "seed included");
}

/* ------------------------------------------------------------------ *
 * 3. Movie Map: real groups, real links
 * ------------------------------------------------------------------ */

for (const seed of [SEEDS[0], SEEDS[1], SEEDS[4]]) {
  const map = await getMap(seed.type, seed.id);
  if (!map) {
    fail(`${seed.title} map`, "no map");
    continue;
  }
  const labels = map.groups.map((g) => g.label);
  if (map.groups.length < 2) fail(`${seed.title} map`, `only ${map.groups.length} group(s)`);
  if (map.groups.some((g) => g.items.length === 0)) fail(`${seed.title} map`, "an empty group was returned");
  if (!labels.includes("Shared themes") && seed.type === "movie") {
    fail(`${seed.title} map`, `no theme group (${labels.join(", ")})`);
  }
  const ids = map.groups.flatMap((g) => g.items.map((i) => `${i.type}:${i.id}`));
  if (new Set(ids).size !== ids.length) fail(`${seed.title} map`, "a title appears in two groups");
  if (ids.length < 10) fail(`${seed.title} map`, `only ${ids.length} connected titles`);
  rows.push(`${seed.title.padEnd(15)} map: ${map.groups.length} groups, ${ids.length} nodes — ${labels.join(" / ")}`);
}

/* ------------------------------------------------------------------ *
 * 4. Pick For Me honours the answers it was given
 * ------------------------------------------------------------------ */

{
  const horror = await pickMovie({
    who: "Just Me",
    kind: "Movie",
    mood: "",
    genre: "Horror",
    story: "",
    period: "Any year",
    runtime: "Any runtime",
    rating: "Any rating",
    language: "Any language",
    platform: "Any platform",
    excludeWatched: false,
    excludeWatchlist: false,
    awardWinning: false,
    exclude: [],
    seed: 3,
  });
  if (horror.items.length === 0) fail("Pick For Me", "Horror returned nothing");
  const offGenre = horror.items.filter((i) => !i.genres.includes("Horror"));
  if (offGenre.length) fail("Pick For Me", `Horror returned non-horror: ${offGenre.map((i) => i.title).join(", ")}`);
  if (horror.items.some((i) => (i.vote ?? 0) < 6)) fail("Pick For Me", "a pick is rated below 6.0");

  const a24 = await pickMovie({
    who: "Just Me",
    kind: "Movie",
    mood: "Mind-blowing",
    genre: "",
    story: "Slow burn",
    period: "Any year",
    runtime: "Any runtime",
    rating: "Highly rated",
    language: "Any language",
    platform: "Any platform",
    excludeWatched: false,
    excludeWatchlist: false,
    awardWinning: false,
    exclude: [],
    seed: 11,
  });
  if (a24.items.length === 0) fail("Pick For Me", "mood + story returned nothing");
  const unmatched = a24.items.filter((i) => !i.genres.some((g) => ["Drama", "Thriller", "Science Fiction", "Mystery"].includes(g)));
  if (unmatched.length) fail("Pick For Me", `mood/story picks outside the asked shelves: ${unmatched.map((i) => i.title).join(", ")}`);

  rows.push(`Pick For Me      horror: ${horror.items.map((i) => i.title).join(", ")}`);
}

/* ------------------------------------------------------------------ *
 * 5. Mood Match resolves a named film instead of guessing
 * ------------------------------------------------------------------ */

{
  const mood = await moodMatch("something like Interstellar but more emotional", []);
  if (mood.items.length === 0) fail("Mood Match", "no items");
  if (!mood.interpretation.some((line) => line.includes("Seeded from"))) {
    fail("Mood Match", `did not resolve the seed (${mood.interpretation.join(" | ")})`);
  }
  if (mood.items.some((i) => i.id === 157336)) fail("Mood Match", "seed included");
  const reasoned = mood.items.filter((i) => (i.why ?? []).length > 0).length;
  if (reasoned < mood.items.length) fail("Mood Match", "some items have no reason");
  rows.push(`Mood Match       ${mood.items.length} items — ${mood.items.slice(0, 4).map((i) => i.title).join(", ")}`);
}

/* ------------------------------------------------------------------ *
 * 6. Blend needs a reason for both people
 * ------------------------------------------------------------------ */

{
  const { blendTaste } = await import("../lib/affinity");
  const blend = await blendTaste({
    nameA: "Whiskeyy",
    nameB: "Matildaa",
    genresA: ["Science Fiction", "Drama"],
    genresB: ["Thriller", "Science Fiction"],
    lovedA: [{ type: "movie", id: 157336, title: "Interstellar" }],
    lovedB: [{ type: "movie", id: 27205, title: "Inception" }],
  });
  if (blend.items.length < 3) fail("Blend", `only ${blend.items.length} item(s) for two Nolan fans`);
  if (blend.items.some((i) => i.id === 157336 || i.id === 27205)) fail("Blend", "a seed film was returned as a pick");
  if (blend.items.some((i) => (i.why ?? []).length === 0)) fail("Blend", "an item has no reason");
  if (blend.items.some((i) => i.score < 3.5)) fail("Blend", "a below-threshold item slipped through");
  rows.push(`Blend            ${blend.items.length} items from ${blend.poolSize} candidates — ${blend.items.slice(0, 4).map((i) => i.title).join(", ")}`);
}

/* ------------------------------------------------------------------ *
 * Report
 * ------------------------------------------------------------------ */

console.log("\nNEXT TICKET · recommendation accuracy\n");
for (const row of rows) console.log("  " + row);

if (failures.length) {
  console.log(`\n${failures.length} failure(s):`);
  for (const f of failures) console.log(`  ✗ ${f.check}: ${f.detail}`);
  process.exit(1);
}

console.log("\nAll accuracy checks passed.");
