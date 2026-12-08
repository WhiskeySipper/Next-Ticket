"use client";

import Link from "next/link";
import { useState } from "react";
import type { PlatformCard } from "@/lib/platforms";
import type { TitleLite } from "@/lib/types";
import { IconChevronLeft } from "./icons";
import { TitleCard } from "./title-card";
import { EmptyState, Skeleton } from "./ui";

type Media = "movie" | "tv";

const TABS: { id: Media; label: string }[] = [
  { id: "movie", label: "Movies" },
  { id: "tv", label: "Series" },
];

export function PlatformView({
  platform,
  movies,
  series,
  moviePages,
  seriesPages,
  configured,
}: {
  platform: PlatformCard;
  movies: TitleLite[];
  series: TitleLite[];
  moviePages: number;
  seriesPages: number;
  configured: boolean;
}) {
  const [tab, setTab] = useState<Media>("movie");
  const [items, setItems] = useState<Record<Media, TitleLite[]>>({ movie: movies, tv: series });
  const [pages, setPages] = useState<Record<Media, number>>({ movie: 1, tv: 1 });
  const [total, setTotal] = useState<Record<Media, number>>({ movie: moviePages, tv: seriesPages });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const list = items[tab];
  const canLoadMore = pages[tab] < total[tab];

  const loadMore = async () => {
    if (loading || !canLoadMore) return;
    const media = tab;
    const next = pages[media] + 1;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/platform?slug=${encodeURIComponent(platform.slug)}&media=${media}&page=${next}`,
      );
      if (!res.ok) throw new Error("platform");
      const json: { items: TitleLite[]; totalPages?: number } = await res.json();
      setItems((prev) => ({ ...prev, [media]: [...prev[media], ...json.items] }));
      setPages((prev) => ({ ...prev, [media]: next }));
      if (json.totalPages) setTotal((prev) => ({ ...prev, [media]: json.totalPages as number }));
    } catch {
      setError("Couldn't reach the catalogue. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 sm:px-6">
      <Link
        href="/platforms"
        className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-white/40 transition hover:text-accent"
      >
        <IconChevronLeft width={12} height={12} />
        All platforms
      </Link>

      <header className="mt-5 flex items-center gap-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-[18px] border border-white/[0.08] bg-[#131110] sm:h-[72px] sm:w-[72px]">
          {platform.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={platform.logo} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="px-1 text-center text-[10px] font-semibold leading-tight text-white/65">
              {platform.name}
            </span>
          )}
        </span>
        <div className="min-w-0">
          <h1 className="font-[family-name:var(--font-display)] text-[clamp(26px,3.8vw,42px)] font-medium leading-[1.05] tracking-[-0.015em] text-white">
            {platform.name}
          </h1>
          <p className="mt-1 text-[12.5px] text-white/45">
            What&apos;s streaming on {platform.name} in the US
          </p>
        </div>
      </header>

      <div className="mt-7 flex items-center gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={`rounded-full border px-4 py-1.5 text-[12px] font-medium transition ${
              tab === t.id
                ? "border-accent bg-accent text-[#171006]"
                : "border-white/10 bg-white/[0.02] text-white/65 hover:border-white/25 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
        <span className="ml-1 text-[11px] text-white/30">
          {list.length}
          {canLoadMore ? "+" : ""} {tab === "movie" ? "movies" : "series"}
        </span>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3 text-[12px] text-red-200/90">
          {error}
        </p>
      )}

      {list.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Nothing here yet."
            body={
              configured
                ? `${platform.name} has no ${tab === "movie" ? "movies" : "series"} listed for this region right now.`
                : "Add a TMDB key to load the live catalogue for this platform."
            }
            action={
              <Link
                href="/platforms"
                className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-[#171006]"
              >
                Browse other platforms
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-x-3.5 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {list.map((item) => (
              <TitleCard key={`${item.type}-${item.id}`} item={item} fill />
            ))}
            {loading &&
              Array.from({ length: 6 }).map((_, i) => (
                <div key={`sk-${i}`}>
                  <Skeleton className="aspect-[2/3] w-full rounded-[12px]" />
                  <Skeleton className="mt-3 h-3 w-4/5" />
                </div>
              ))}
          </div>

          {canLoadMore && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loading}
                className="rounded-xl border border-white/12 bg-white/[0.03] px-6 py-3 text-sm font-medium text-white/85 transition hover:border-accent/40 hover:text-accent disabled:opacity-50"
              >
                {loading ? "Loading more…" : "Load more"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
