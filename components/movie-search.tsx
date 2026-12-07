"use client";

import { useEffect, useRef, useState } from "react";
import type { SearchResult, TitleLite } from "@/lib/types";
import { IconSearch, IconStar } from "./icons";
import { Poster } from "./poster";

export function MovieSearch({
  onSelect,
  placeholder = "Search a film or show…",
  autoFocus,
  compact,
}: {
  onSelect: (item: TitleLite) => void;
  placeholder?: string;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const [q, setQ] = useState("");
  const [data, setData] = useState<SearchResult | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const box = useRef<HTMLDivElement>(null);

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
        if (res.ok) {
          setData(await res.json());
          setOpen(true);
        }
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 240);
    return () => {
      window.clearTimeout(t);
      controller.abort();
    };
  }, [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div ref={box} className="relative">
      <div
        className={`flex items-center gap-2 rounded-xl border border-white/10 bg-[#141312] transition focus-within:border-accent/60 ${
          compact ? "px-3 py-2.5" : "px-4 py-3.5"
        }`}
      >
        <IconSearch width={16} height={16} className="shrink-0 text-accent/80" />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => data && setOpen(true)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/30"
        />
        {loading && <span className="h-3 w-3 shrink-0 animate-spin rounded-full border border-white/20 border-t-accent" />}
      </div>

      {open && data && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-[#151413] shadow-[0_30px_70px_-20px_rgba(0,0,0,1)]">
          {data.items.length === 0 ? (
            <p className="px-4 py-5 text-xs text-white/45">
              Nothing found. {data.configured ? "Try another spelling." : "Offline catalogue is limited — add TMDB_API_KEY."}
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto p-1.5">
              {data.items.slice(0, 7).map((item) => (
                <li key={`${item.type}-${item.id}`}>
                  <button
                    onClick={() => {
                      onSelect(item);
                      setOpen(false);
                      setQ("");
                      setData(null);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/[0.05]"
                  >
                    <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md border border-white/10">
                      <Poster item={item} compact sizes="40px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{item.title}</p>
                      <p className="text-[11px] text-white/40">
                        {item.type === "tv" ? "TV" : "Film"} · {item.year ?? "—"}
                      </p>
                    </div>
                    {item.vote !== null && (
                      <span className="flex items-center gap-1 text-[11px] text-white/45">
                        <IconStar width={10} height={10} className="text-accent" fill="currentColor" />
                        {item.vote.toFixed(1)}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
