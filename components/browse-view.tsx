"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { TitleLite } from "@/lib/types";
import { Q_GENRES } from "@/lib/brand";
import { IconFilm } from "./icons";
import { TitleCard } from "./title-card";
import { EmptyState, PageHeader, Pill, Skeleton, selectCompact } from "./ui";

type Media = "movie" | "tv" | "anime";

const DECADES = ["2020s", "2010s", "2000s", "1990s", "Classics"];
const LANGS = ["English", "Malayalam", "Hindi", "Tamil", "Telugu", "Korean", "Japanese", "Spanish", "French"];
const RATINGS = [
  { label: "Any rating", value: "any" },
  { label: "7.0+", value: "7" },
  { label: "7.5+", value: "7.5" },
  { label: "8.0+", value: "8" },
];
const SORTS = [
  { label: "Most popular", value: "popularity" },
  { label: "Highest rated", value: "rating" },
  { label: "Newest first", value: "newest" },
  { label: "Oldest first", value: "oldest" },
];

export function BrowseView({
  media,
  title,
  blurb,
}: {
  media: Media;
  title: string;
  blurb: string;
}) {
  const [items, setItems] = useState<TitleLite[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configured, setConfigured] = useState(true);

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

  const activeFilters = [genre, decade, language, minVote !== "any" ? minVote : "", sort !== "popularity" ? sort : ""].filter(Boolean).length;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-10 sm:px-6">
      <div className="anim-fade-up">
        <PageHeader
          icon={<IconFilm width={13} height={13} />}
          eyebrow="The lobby board"
          title={title}
          blurb={blurb}
        />
        {!loading && (
          <p className="mt-4 text-[11px] text-white/35">
            {items.length} titles loaded{totalPages > 1 ? ` · page ${page} of ${totalPages}` : ""}
          </p>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-white/[0.07] bg-[#121110] p-3 sm:p-4">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          <select className={selectCompact} value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Genre">
            <option value="">All genres</option>
            {Q_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select className={selectCompact} value={decade} onChange={(e) => setDecade(e.target.value)} aria-label="Decade">
            <option value="">Any decade</option>
            {DECADES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select className={selectCompact} value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language">
            <option value="">Any language</option>
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select className={selectCompact} value={minVote} onChange={(e) => setMinVote(e.target.value)} aria-label="Minimum rating">
            {RATINGS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <select className={selectCompact} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        {activeFilters > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {genre && <Pill size="sm" active onClick={() => setGenre("")}>{genre} ✕</Pill>}
            {decade && <Pill size="sm" active onClick={() => setDecade("")}>{decade} ✕</Pill>}
            {language && <Pill size="sm" active onClick={() => setLanguage("")}>{language} ✕</Pill>}
            {minVote !== "any" && <Pill size="sm" active onClick={() => setMinVote("any")}>Rating {minVote}+ ✕</Pill>}
            {sort !== "popularity" && <Pill size="sm" active onClick={() => setSort("popularity")}>Sorted ✕</Pill>}
            <button
              onClick={() => {
                setGenre("");
                setDecade("");
                setLanguage("");
                setMinVote("any");
                setSort("popularity");
              }}
              className="text-[11px] text-white/40 underline-offset-2 hover:text-white hover:underline"
            >
              Reset all
            </button>
          </div>
        )}
      </div>

      {!configured && (
        <p className="mt-4 text-[11px] leading-relaxed text-white/35">
          Sample catalogue mode — filters still work, but the library is small. Add{" "}
          <code className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-accent/80">TMDB_API_KEY</code> for the full
          catalogue and live artwork.
        </p>
      )}

      {error && <div className="mt-6 rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200/90">{error}</div>}

      {loading ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="aspect-[2/3] w-full rounded-[18px]" />
              <Skeleton className="mt-3 h-3 w-4/5" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No tickets for that combination"
            body="Loosen a filter — try a different decade or let the rating drop a little. The best discoveries usually live just outside the obvious."
            action={
              <button
                onClick={() => {
                  setGenre("");
                  setDecade("");
                  setLanguage("");
                  setMinVote("any");
                }}
                className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-[#171006]"
              >
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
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
                {more ? "Loading more…" : "Load more tickets"}
              </button>
              <Link href="/pick" className="text-xs text-white/35 transition hover:text-accent">
                Can&apos;t decide? Let us pick →
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
