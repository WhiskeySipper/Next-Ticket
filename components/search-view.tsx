"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { SearchResult } from "@/lib/types";
import { IconSearch } from "./icons";
import { Poster } from "./poster";
import { TitleCard } from "./title-card";
import { EmptyState, PageHeader, Pill, Skeleton } from "./ui";
import { useStore } from "./store";

const FILTERS = ["All", "Movies", "TV", "People"] as const;

export function SearchView({ initialQuery }: { initialQuery: string }) {
  const [q, setQ] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(initialQuery);
  const [data, setData] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const { state, pushSearch, recordView } = useStore();

  useEffect(() => {
    if (!submitted.trim()) {
      setData(null);
      return;
    }
    let alive = true;
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(submitted)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!alive) return;
        setData(json);
        pushSearch(submitted);
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted]);

  const items = useMemo(() => {
    const all = data?.items ?? [];
    if (filter === "Movies") return all.filter((i) => i.type === "movie");
    if (filter === "TV") return all.filter((i) => i.type === "tv");
    if (filter === "People") return [];
    return all;
  }, [data, filter]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-10 sm:px-6">
      <PageHeader
        icon={<IconSearch width={13} height={13} />}
        eyebrow="Search"
        title={
          submitted ? (
            <>
              Results for <span className="text-accent">“{submitted}”</span>
            </>
          ) : (
            "What are we looking for?"
          )
        }
        blurb="Titles, people, genres — the whole lobby in one search."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(q.trim());
        }}
        className="mt-6 flex max-w-2xl items-center gap-2 rounded-xl border border-white/10 bg-[#0f0e0d] p-1.5"
      >
        <span className="pl-2 text-white/35">
          <IconSearch width={17} height={17} />
        </span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Movies, TV, anime, actors, directors, genres…"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white outline-none placeholder:text-white/25"
        />
        <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-[12px] font-bold uppercase tracking-[0.06em] text-[#171006] transition hover:bg-accent-2">
          Search
        </button>
      </form>

      {!submitted && (
        <div className="mt-8 space-y-5">
          {state.searches.length > 0 && (
            <div>
              <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/30">Recent</p>
              <div className="flex flex-wrap gap-2">
                {state.searches.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setQ(s);
                      setSubmitted(s);
                    }}
                    className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:border-accent/40 hover:text-accent"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          <EmptyState
            title="Search the whole lobby"
            body="Try a title, a director, a language or a mood-adjacent genre. Results update the moment you submit."
          />
        </div>
      )}

      {submitted && (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-1.5">
            {FILTERS.map((f) => (
              <Pill key={f} size="sm" active={filter === f} onClick={() => setFilter(f)}>
                {f}
              </Pill>
            ))}
            {data && (
              <span className="ml-auto text-[11px] text-white/30">
                {items.length} titles{data.people.length ? ` · ${data.people.length} people` : ""}
              </span>
            )}
          </div>

          {loading && (
            <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>
                  <Skeleton className="aspect-[2/3] w-full rounded-[18px]" />
                  <Skeleton className="mt-3 h-3 w-4/5" />
                </div>
              ))}
            </div>
          )}

          {!loading && data && items.length === 0 && filter !== "People" && (
            <div className="mt-7">
              <EmptyState
                title="Nothing in the lobby"
                body={`No titles matched “${submitted}”. ${
                  data.configured ? "Try fewer words or another spelling." : "The offline catalogue is small — add TMDB_API_KEY for the full library."
                }`}
              />
            </div>
          )}

          {!loading && items.length > 0 && (
            <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {items.map((item) => (
                <TitleCard key={`${item.type}-${item.id}`} item={item} fill />
              ))}
            </div>
          )}

          {(filter === "All" || filter === "People") && data && data.people.length > 0 && (
            <div className="mt-10">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">People</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {data.people.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#121110] p-3">
                    {p.profile ? (
                      <img src={p.profile} alt="" className="h-12 w-12 rounded-full object-cover" />
                    ) : (
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-[11px] font-semibold">
                        {p.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm text-white">{p.name}</p>
                      <p className="text-[11px] text-white/40">{p.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
