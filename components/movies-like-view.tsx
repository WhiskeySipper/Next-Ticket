"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { SimilarItem, TitleLite } from "@/lib/types";
import { Q_GENRES } from "@/lib/brand";
import { IconSparkles, IconTicketAdd } from "./icons";
import { MovieSearch } from "./movie-search";
import { Poster } from "./poster";
import { SimilarCard } from "./similar-card";
import { EmptyState, Skeleton, selectClass } from "./ui";
import { useStore } from "./store";

type Payload = { base: TitleLite | null; items: SimilarItem[]; configured: boolean };

const DECADES = ["2020s", "2010s", "2000s", "1990s", "Classics"];
const LANGS = ["English", "Malayalam", "Hindi", "Tamil", "Telugu", "Korean", "Japanese", "Spanish", "French"];

type Filters = { genre: string; decade: string; language: string; minVote: string };

const EMPTY_FILTERS: Filters = { genre: "", decade: "", language: "", minVote: "any" };

const PRESETS = [
  { id: "more", label: "More Like This", patch: {} as Partial<Filters> },
  { id: "vibe", label: "Same Vibe", patch: { minVote: "7" } as Partial<Filters> },
  { id: "story", label: "Same Storytelling", patch: { decade: "2010s" } as Partial<Filters> },
  { id: "dark", label: "Dark and Twisted", patch: { genre: "Thriller" } as Partial<Filters> },
  { id: "emotional", label: "Emotional Movies", patch: { genre: "Drama" } as Partial<Filters> },
  { id: "hidden", label: "Hidden Gems", patch: { minVote: "7.5" } as Partial<Filters> },
];

export function MoviesLikeView({ initial }: { initial?: { type: string; id: string } | null }) {
  const [base, setBase] = useState<TitleLite | null>(null);
  const [items, setItems] = useState<SimilarItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configured, setConfigured] = useState(true);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { recordView } = useStore();

  const fetchSimilar = useCallback(async (seed: TitleLite, f: Filters) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ type: seed.type, id: String(seed.id) });
    if (f.genre) params.set("genre", f.genre);
    if (f.decade) params.set("decade", f.decade);
    if (f.language) params.set("language", f.language);
    if (f.minVote !== "any") params.set("minVote", f.minVote);
    try {
      const res = await fetch(`/api/similar?${params}`);
      if (!res.ok) throw new Error("similar");
      const json: Payload = await res.json();
      setBase(json.base ?? seed);
      setItems(json.items ?? []);
      setConfigured(json.configured);
    } catch {
      setError("Couldn't build the match list. Try another title.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initial) return;
    const seed: TitleLite = {
      id: Number(initial.id),
      type: initial.type === "tv" ? "tv" : "movie",
      title: "",
      year: null,
      poster: null,
      backdrop: null,
      overview: "",
      vote: null,
      votes: 0,
      genres: [],
      popularity: 0,
    };
    fetchSimilar(seed, EMPTY_FILTERS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = (f: Filters) => {
    setFilters(f);
    if (base) fetchSimilar(base, f);
  };

  const activePreset = PRESETS.find((p) => {
    const keys = Object.keys(p.patch) as (keyof Filters)[];
    return keys.length > 0 && keys.every((k) => filters[k] === p.patch[k]);
  });

  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-14 pt-10 sm:px-6">
      <header className="mx-auto max-w-2xl text-center">
        <p className="mb-3 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-accent/80">
          <IconTicketAdd width={13} height={13} /> Movies Like
        </p>
        <h1 className="text-[clamp(28px,4.2vw,44px)] font-semibold leading-[1.08] tracking-[-0.02em] text-white">
          Find movies like...
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-white/45">
          Search any film you loved. We&apos;ll show you what to watch next and why each match fits.
        </p>
      </header>

      <div className="mx-auto mt-6 max-w-[620px]">
        <MovieSearch
          onSelect={(t) => fetchSimilar(t, filters)}
          placeholder="Search any film — Interstellar, Parasite, Past Lives…"
        />
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {PRESETS.map((p) => {
          const active = activePreset?.id === p.id;
          return (
            <button
              key={p.id}
              onClick={() => applyFilters({ ...EMPTY_FILTERS, ...p.patch })}
              className={`rounded-full border px-3.5 py-1.5 text-[11.5px] transition ${
                active
                  ? "border-accent bg-accent text-[#171006]"
                  : "border-white/12 bg-white/[0.02] text-white/65 hover:border-accent/45 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          );
        })}
        <button
          onClick={() => setShowAdvanced((v) => !v)}
          className="rounded-full border border-white/12 px-3.5 py-1.5 text-[11.5px] text-white/45 transition hover:border-white/25 hover:text-white"
        >
          {showAdvanced ? "Hide filters" : "Filters"}
        </button>
      </div>

      {showAdvanced && (
        <div className="mx-auto mt-3 grid max-w-[760px] gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select className={selectClass} value={filters.genre} onChange={(e) => applyFilters({ ...filters, genre: e.target.value })} aria-label="Filter genre">
            <option value="">Any genre</option>
            {Q_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select className={selectClass} value={filters.decade} onChange={(e) => applyFilters({ ...filters, decade: e.target.value })} aria-label="Filter decade">
            <option value="">Any decade</option>
            {DECADES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select className={selectClass} value={filters.language} onChange={(e) => applyFilters({ ...filters, language: e.target.value })} aria-label="Filter language">
            <option value="">Any language</option>
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select className={selectClass} value={filters.minVote} onChange={(e) => applyFilters({ ...filters, minVote: e.target.value })} aria-label="Filter rating">
            <option value="any">Any rating</option>
            <option value="7">7.0+</option>
            <option value="7.5">7.5+</option>
            <option value="8">8.0+</option>
          </select>
        </div>
      )}

      {base && base.title && (
        <div className="mx-auto mt-7 flex max-w-[760px] flex-col items-center gap-3 rounded-xl border border-white/8 bg-[#141312] p-3 sm:flex-row">
          <Link
            href={`/title/${base.type}/${base.id}`}
            onClick={() => recordView(base)}
            className="h-[74px] w-[50px] shrink-0 overflow-hidden rounded-md border border-white/10"
          >
            <Poster item={base} compact sizes="50px" />
          </Link>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="text-[9.5px] uppercase tracking-[0.22em] text-accent/70">Because you loved</p>
            <p className="truncate text-[15px] font-medium text-white">{base.title}</p>
            <p className="text-[11px] text-white/40">
              {base.year ?? "—"} · {base.genres.slice(0, 3).join(" · ") || "Genres unavailable"}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link
              href={`/movie-map?type=${base.type}&id=${base.id}`}
              className="rounded-lg border border-white/12 px-3 py-2 text-[11px] text-white/70 transition hover:border-accent/40 hover:text-accent"
            >
              Open the map
            </Link>
          </div>
        </div>
      )}

      <div className="mt-7">
        {error && (
          <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200/90">{error}</div>
        )}

        {!base && !loading && (
          <EmptyState
            icon={<IconSparkles width={22} height={22} />}
            title="Choose a film to begin"
            body="Search for something you love above. We'll explain why each recommendation belongs in the same room — and you can filter the list by genre, decade, language or rating."
          />
        )}

        {loading && (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex gap-3 rounded-xl border border-white/8 bg-[#141312] p-3">
                <Skeleton className="h-[138px] w-[92px] shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2 py-1">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-5/6" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && base && base.title && items.length === 0 && (
          <EmptyState
            title="No matches with those filters"
            body="That combination was too strict. Clear one filter — decade is usually the culprit."
            action={
              <button
                onClick={() => applyFilters(EMPTY_FILTERS)}
                className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-[#171006]"
              >
                Clear filters
              </button>
            }
          />
        )}

        {!loading && items.length > 0 && (
          <>
            <p className="mb-3 text-[11px] text-white/35">
              {items.length} matches {base?.title ? `for ${base.title}` : ""}
              {!configured ? " · sample catalogue" : ""}
            </p>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((item, i) => (
                <SimilarCard key={`${item.type}-${item.id}`} item={item} rank={i + 1} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
