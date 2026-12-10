"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Section, TitleLite } from "@/lib/types";
import { Q_GENRES } from "@/lib/brand";
import { IconPlay } from "./icons";
import { Poster } from "./poster";
import { PosterScore } from "./poster-score";
import { TitleCard } from "./title-card";
import { EmptyState, Skeleton } from "./ui";

type Media = "movie" | "tv" | "anime";

const DECADES = ["2020s", "2010s", "2000s", "1990s", "Classics"];
const LANGS = ["English", "Malayalam", "Hindi", "Tamil", "Telugu", "Korean", "Japanese", "Spanish", "French"];
const RATINGS = [
  { label: "Rating", value: "any" },
  { label: "7.0+", value: "7" },
  { label: "7.5+", value: "7.5" },
  { label: "8.0+", value: "8" },
];
const SORTS = [
  { label: "Popular", value: "popularity" },
  { label: "Top rated", value: "rating" },
  { label: "Newest", value: "newest" },
  { label: "Oldest", value: "oldest" },
];

const opts = (placeholder: string, values: string[]) => [
  { label: placeholder, value: "" },
  ...values.map((v) => ({ label: v, value: v })),
];

function Chevron() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

/** A pill that opens a native select — the ArrowTV filter row, keyword-friendly. */
function FilterChip({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
}) {
  const current = options.find((o) => o.value === value);
  return (
    <label
      className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-medium transition ${
        value
          ? "border-accent/45 bg-accent/[0.1] text-accent"
          : "border-white/12 bg-white/[0.03] text-white/70 hover:border-white/25 hover:text-white"
      }`}
    >
      <span>{value ? current?.label ?? label : label}</span>
      <Chevron />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
      >
        {options.map((o) => (
          <option key={`${label}-${o.value}`} value={o.value} className="bg-[#121110] text-white">
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function BrowseView({
  media,
  title,
  blurb,
}: {
  media: Media;
  title: string;
  blurb: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<TitleLite[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configured, setConfigured] = useState(true);
  const [featured, setFeatured] = useState<TitleLite | null>(null);
  const [upcoming, setUpcoming] = useState<TitleLite[]>([]);

  const [genre, setGenre] = useState("");
  const [decade, setDecade] = useState("");
  const [language, setLanguage] = useState("");
  const [minVote, setMinVote] = useState("any");
  const [sort, setSort] = useState("popularity");

  const reqId = useRef(0);

  const load = useCallback(
    async (nextPage: number, append: boolean) => {
      const id = ++reqId.current;
      if (append) setMore(true);
      else setLoading(true);
      setError(null);
      const params = new URLSearchParams({ media, page: String(nextPage), sort });
      if (genre) params.set("genre", genre);
      if (decade) params.set("decade", decade);
      if (language) params.set("language", language);
      if (minVote !== "any") params.set("minVote", minVote);
      try {
        const res = await fetch(`/api/browse?${params}`);
        if (!res.ok) throw new Error("browse");
        const json = await res.json();
        if (id !== reqId.current) return;
        setConfigured(json.configured);
        setTotalPages(json.totalPages ?? 1);
        setItems((prev) => (append ? [...prev, ...json.items] : json.items));
        setPage(nextPage);
        if (nextPage === 1 && !append) {
          const billboard =
            (json.items as TitleLite[]).find((i) => i.backdrop) ?? (json.items as TitleLite[])[0] ?? null;
          setFeatured(billboard);
        }
      } catch {
        if (id === reqId.current) setError("Couldn't load this shelf. Try again in a moment.");
      } finally {
        if (id === reqId.current) {
          setLoading(false);
          setMore(false);
        }
      }
    },
    [media, genre, decade, language, minVote, sort],
  );

  useEffect(() => {
    load(1, false);
  }, [load]);

  // The upcoming rail lives in the lobby rows; fetched once per visit.
  useEffect(() => {
    let alive = true;
    fetch("/api/rows")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { sections?: Section[] } | null) => {
        const row = json?.sections?.find((s) => s.id === "upcoming");
        if (alive && row?.items?.length) setUpcoming(row.items.slice(0, 14));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const activeFilters =
    [genre, decade, language, minVote !== "any" ? minVote : "", sort !== "popularity" ? sort : ""].filter(Boolean)
      .length;

  const reset = () => {
    setGenre("");
    setDecade("");
    setLanguage("");
    setMinVote("any");
    setSort("popularity");
  };

  const pickRandom = () => {
    const pool = items.length ? items : upcoming;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    router.push(`/title/${pick.type}/${pick.id}`);
  };

  return (
    <div className="pb-12">
      {/* Billboard — the featured film of the moment */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          {featured?.backdrop ? (
            <img
              src={featured.backdrop}
              alt=""
              className="h-full w-full object-cover object-center opacity-80"
              loading="eager"
              decoding="async"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(80%_70%_at_70%_10%,rgba(217,165,102,0.22),rgba(13,11,9,0))]" />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#0d0b09_8%,rgba(13,11,9,0.86)_42%,rgba(13,11,9,0.25)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#0d0b09_2%,rgba(13,11,9,0.1)_45%,rgba(13,11,9,0.5)_100%)]" />
        </div>

        <div className="mx-auto flex min-h-[420px] max-w-[1400px] flex-col justify-end px-4 pb-9 pt-16 sm:min-h-[500px] sm:px-6 sm:pb-12">
          {featured ? (
            <div className="anim-fade-up max-w-xl">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-accent/85">
                {[featured.year, featured.genres[0], media === "tv" ? "Series" : "Movie"].filter(Boolean).join(" · ")}
              </p>
              <h1 className="mt-2.5 font-[family-name:var(--font-display)] text-[clamp(32px,5vw,60px)] leading-[1.02] tracking-[-0.02em] text-white drop-shadow-[0_8px_30px_rgba(0,0,0,0.55)]">
                {featured.title}
              </h1>
              {featured.overview && (
                <p className="mt-3 line-clamp-3 max-w-lg text-[12.5px] leading-relaxed text-white/60">
                  {featured.overview}
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/title/${featured.type}/${featured.id}`}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[12.5px] font-bold text-black transition hover:bg-white/90"
                >
                  <IconPlay width={13} height={13} fill="currentColor" /> Play
                </Link>
                <Link
                  href={`/title/${featured.type}/${featured.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.07] px-5 py-2.5 text-[12.5px] font-medium text-white/90 backdrop-blur transition hover:border-accent/45 hover:text-accent"
                >
                  More info
                </Link>
                <PosterScore
                  type={featured.type}
                  id={featured.id}
                  vote={featured.vote}
                  releaseDate={featured.releaseDate}
                />
              </div>
            </div>
          ) : (
            <Skeleton className="h-32 w-full max-w-md rounded-2xl" />
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="mt-9 anim-fade-up">
          <h2 className="font-[family-name:var(--font-display)] text-[clamp(26px,3.4vw,38px)] leading-[1.05] tracking-[-0.01em] text-white">
            {title}
          </h2>
          <p className="mt-1.5 text-[13px] text-white/45">{blurb}</p>
        </div>

        {/* filters */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={pickRandom}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.03] px-3.5 py-2 text-[12px] font-medium text-white/75 transition hover:border-accent/45 hover:text-accent"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
            </svg>
            Random
          </button>

          <FilterChip label="Genre" value={genre} onChange={setGenre} options={opts("Genre", [...Q_GENRES])} />
          <FilterChip label="Year" value={decade} onChange={setDecade} options={opts("Year", DECADES)} />
          <FilterChip label="Popular" value={sort === "popularity" ? "" : sort} onChange={(v) => setSort(v || "popularity")} options={[{ label: "Popular", value: "" }, ...SORTS.slice(1)]} />
          <FilterChip label="Rating" value={minVote === "any" ? "" : minVote} onChange={(v) => setMinVote(v || "any")} options={[{ label: "Rating", value: "" }, ...RATINGS.slice(1)]} />
          <FilterChip label="Language" value={language} onChange={setLanguage} options={opts("Language", LANGS)} />

          {activeFilters > 0 && (
            <button
              type="button"
              onClick={reset}
              className="text-[11px] text-white/40 underline-offset-2 transition hover:text-accent hover:underline"
            >
              Reset all
            </button>
          )}
        </div>

        {/* genre strip */}
        <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <button
            type="button"
            onClick={() => setGenre("")}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
              genre === ""
                ? "border-accent bg-accent text-[#171006]"
                : "border-white/10 text-white/55 hover:border-white/25 hover:text-white"
            }`}
          >
            All
          </button>
          {Q_GENRES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenre(genre === g ? "" : g)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                genre === g
                  ? "border-accent bg-accent text-[#171006]"
                  : "border-white/10 text-white/55 hover:border-white/25 hover:text-white"
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* upcoming */}
        {upcoming.length > 0 && (
          <section className="mt-8">
            <div className="mb-3 flex items-end justify-between gap-3">
              <h3 className="font-[family-name:var(--font-display)] text-[20px] text-white">Upcoming</h3>
              <span className="truncate text-[11px] text-white/30">Coming soon to a screen near you</span>
            </div>
            <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              {upcoming.map((item) => (
                <Link
                  key={`up-${item.type}-${item.id}`}
                  href={`/title/${item.type}/${item.id}`}
                  className="group flex w-[186px] shrink-0 items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2 transition hover:border-accent/35 hover:bg-white/[0.04]"
                >
                  <div className="h-[66px] w-11 shrink-0 overflow-hidden rounded-md border border-white/10">
                    <Poster item={item} compact sizes="44px" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-accent/70">Coming soon</p>
                    <p className="mt-0.5 line-clamp-2 text-[12px] font-medium leading-tight text-white/90 group-hover:text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[10px] text-white/35">{item.year ?? "TBA"}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {!configured && (
          <p className="mt-5 text-[11px] leading-relaxed text-white/35">
            Sample catalogue mode — filters still work, but the library is small. Add{" "}
            <code className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-accent/80">TMDB_API_KEY</code> for the full
            catalogue and live artwork.
          </p>
        )}

        {!loading && (
          <p className="mt-6 text-[11px] text-white/35">
            {items.length} titles loaded{totalPages > 1 ? ` · page ${page} of ${totalPages}` : ""}
          </p>
        )}

        {error && (
          <div className="mt-4 rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200/90">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="aspect-[2/3] w-full rounded-[12px]" />
                <Skeleton className="mt-3 h-3 w-4/5" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No tickets for that combination"
              body="Loosen a filter — try a different decade or let the rating drop a little. The best discoveries usually live just outside the obvious."
              action={
                <button
                  onClick={reset}
                  className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-[#171006]"
                >
                  Clear filters
                </button>
              }
            />
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {items.map((item) => (
                <TitleCard key={`${item.type}-${item.id}`} item={item} fill />
              ))}
            </div>
            {page < totalPages && (
              <div className="mt-10 flex flex-col items-center gap-3">
                <button
                  onClick={() => load(page + 1, true)}
                  disabled={more}
                  className="rounded-xl border border-white/12 bg-white/[0.03] px-6 py-3 text-sm font-medium text-white/85 transition hover:border-accent/40 hover:text-accent disabled:opacity-50"
                >
                  {more ? "Loading more…" : "Load more"}
                </button>
                <Link href="/pick" className="text-xs text-white/35 transition hover:text-accent">
                  Can&apos;t decide? Let us pick →
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
