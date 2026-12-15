"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SearchResult } from "@/lib/types";
import { IconClose, IconSearch, IconStar } from "./icons";
import { Poster } from "./poster";
import { useStore } from "./store";

const TRENDING = ["Interstellar", "Parasite", "Anime", "Christopher Nolan", "Romance", "Severance"];

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [data, setData] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { state, pushSearch, recordView } = useStore();

  useEffect(() => {
    if (!open) return;
    setQ("");
    setData(null);
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!q.trim()) {
      setData(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (res.ok) setData(await res.json());
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => {
      window.clearTimeout(t);
      controller.abort();
    };
  }, [q]);

  const submit = (term: string) => {
    const value = term.trim();
    if (!value) return;
    pushSearch(value);
    onClose();
    router.push(`/search?q=${encodeURIComponent(value)}`);
  };

  const suggestions = useMemo(() => (data?.items ?? []).slice(0, 6), [data]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[140] flex items-start justify-center bg-black/75 pt-[env(safe-area-inset-top)] backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Search">
      <button className="absolute inset-0 cursor-default" aria-label="Close search" onClick={onClose} />
      <div className="anim-fade-up christmas-search relative z-10 mt-0 w-full max-w-2xl overflow-hidden border border-white/10 bg-[#121110] shadow-[0_50px_120px_-30px_rgba(0,0,0,1)] sm:mt-[8vh] sm:rounded-3xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(q);
          }}
          className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5"
        >
          <IconSearch width={18} height={18} className="text-accent" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search movies, shows, people, genres…"
            className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/30"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-2 py-1 text-[10px] uppercase tracking-wider text-white/40 transition hover:text-white"
          >
            Esc
          </button>
        </form>

        <div className="max-h-[68vh] overflow-y-auto p-3">
          {!q && (
            <div className="space-y-5 p-2">
              {state.searches.length > 0 && (
                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Your recent searches</p>
                  <div className="flex flex-wrap gap-2">
                    {state.searches.map((s) => (
                      <button
                        key={s}
                        onClick={() => submit(s)}
                        className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/70 transition hover:border-accent/40 hover:text-white"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Trending searches</p>
                <div className="flex flex-wrap gap-2">
                  {TRENDING.map((s) => (
                    <button
                      key={s}
                      onClick={() => submit(s)}
                      className="rounded-full border border-white/10 bg-white/[0.02] px-3 py-1.5 text-xs text-white/70 transition hover:border-accent/40 hover:text-white"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-white/30">Tip: search a genre like “anime” or a director like “Villeneuve”.</p>
            </div>
          )}

          {loading && (
            <div className="space-y-2 p-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-14 rounded-xl" />
              ))}
            </div>
          )}

          {!loading && q && data && suggestions.length === 0 && data.people.length === 0 && (
            <p className="p-6 text-center text-sm text-muted">
              Nothing matched “{q}”. {data.configured ? "Try a different spelling." : "The offline catalogue is small — add TMDB_API_KEY for the full library."}
            </p>
          )}

          {!loading && suggestions.length > 0 && (
            <ul className="space-y-1">
              {suggestions.map((item) => (
                <li key={`${item.type}-${item.id}`}>
                  <button
                    onClick={() => {
                      recordView(item);
                      pushSearch(q);
                      onClose();
                      router.push(`/title/${item.type}/${item.id}`);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/[0.05]"
                  >
                    <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md border border-white/10">
                      <Poster item={item} compact sizes="40px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{item.title}</p>
                      <p className="truncate text-[11px] text-muted">
                        {item.type === "tv" ? "TV" : "Film"} · {item.year ?? "—"}
                        {item.genres[0] ? ` · ${item.genres[0]}` : ""}
                      </p>
                    </div>
                    {item.vote !== null && (
                      <span className="flex items-center gap-1 text-[11px] text-white/50">
                        <IconStar width={10} height={10} className="text-accent" fill="currentColor" />
                        {item.vote.toFixed(1)}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {!loading && data && data.people.length > 0 && (
            <div className="mt-3 border-t border-white/10 pt-3">
              <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">People</p>
              <div className="flex flex-wrap gap-2 px-2">
                {data.people.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => submit(p.name)}
                    className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/70 hover:border-accent/40 hover:text-white"
                  >
                    {p.name} <span className="text-white/30">· {p.role}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {q && (
            <button
              onClick={() => submit(q)}
              className="mt-3 flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-left text-sm text-white/80 transition hover:border-accent/40"
            >
              See all results for “{q}”
              <IconClose width={14} height={14} className="rotate-45 text-accent" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
