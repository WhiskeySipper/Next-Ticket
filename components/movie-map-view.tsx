"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { MapGroup, MapItem, TitleLite } from "@/lib/types";
import { IconChevronRight, IconMap, IconSparkles } from "./icons";
import { MovieSearch } from "./movie-search";
import { Poster } from "./poster";
import { MovieverseIconButton } from "./movieverse";
import { EmptyState, Skeleton } from "./ui";
import { useStore } from "./store";

type Payload = { center: TitleLite; groups: MapGroup[]; configured: boolean };

const GROUP_COLORS = ["#d9a566", "#5eead4", "#c4b5fd", "#fda4af", "#86efac", "#7dd3fc"];

/** The reason, compressed to something that fits under a node. */
function shortReason(why?: string[]): string | null {
  const first = why?.[0];
  if (!first) return null;
  const themes = /^Shares (\d+) themes/.exec(first);
  if (themes) return `${themes[1]} shared themes`;
  const oneTheme = /^Shares the theme (.+)$/.exec(first);
  if (oneTheme) return `theme: ${oneTheme[1]}`;
  const director = /^Same filmmaker: (.+)$/.exec(first);
  if (director) return `dir. ${director[1]}`;
  return first;
}

export function MovieMapView({ initial }: { initial?: { type: string; id: string } | null }) {
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { recordView } = useStore();

  const load = useCallback(
    async (type: string, id: number, push = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/map?type=${type}&id=${id}`);
        if (!res.ok) throw new Error("map");
        const json: Payload = await res.json();
        setData(json);
        recordView(json.center);
        if (push && typeof window !== "undefined") {
          const url = `/movie-map?type=${type}&id=${id}`;
          window.history.replaceState(null, "", url);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
        setError("Couldn't build that map. Try another title.");
      } finally {
        setLoading(false);
      }
    },
    [recordView],
  );

  useEffect(() => {
    if (initial?.id) load(initial.type === "tv" ? "tv" : "movie", Number(initial.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalNodes = data?.groups.reduce((n, g) => n + Math.min(g.items.length, 5), 0) ?? 0;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-10 sm:px-6">
      <header className="max-w-2xl">
        <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-accent/80">
          <IconMap width={13} height={13} /> Movie Map
        </p>
        <h1 className="text-[clamp(28px,4.2vw,44px)] font-semibold leading-[1.08] tracking-[-0.02em] text-white">
          Movie Map
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-white/45">
          Explore the connections between movies. Click on a movie to see what else is related to it.
        </p>
      </header>

      <div className="mt-5 max-w-2xl">
        <MovieSearch onSelect={(t) => load(t.type, t.id, true)} placeholder="Search a film to map — Interstellar, Parasite, Spirited Away…" />
      </div>

      {error && <div className="mt-6 rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200/90">{error}</div>}

      {!data && !loading && (
        <div className="mt-8">
          <EmptyState
            icon={<IconMap width={22} height={22} />}
            title="No film selected yet"
            body="Search for a title above and we'll draw its neighbourhood from real connections: the same themes, the same filmmaker, the same series, familiar faces — and the closest matches that don't already sit in one of those groups."
          />
        </div>
      )}

      {loading && (
        <div className="mt-8 space-y-4">
          <Skeleton className="mx-auto h-[520px] w-full max-w-[860px] rounded-[32px]" />
        </div>
      )}

      {data && !loading && (
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-white/40">
              {data.groups.length} connection groups · {totalNodes} related titles
              {!data.configured ? " · sample catalogue" : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              {data.groups.map((g, i) => (
                <span key={g.id} className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-white/45">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: GROUP_COLORS[i % GROUP_COLORS.length] }} />
                  {g.label}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 hidden overflow-hidden rounded-2xl border border-white/8 bg-[radial-gradient(70%_70%_at_50%_40%,#191817_0%,#0c0b0b_100%)] lg:block">
            <MapCanvas data={data} onSelect={(t) => load(t.type, t.id, true)} />
          </div>

          <div className="mt-4 rounded-xl border border-white/8 bg-[#121110] px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">How to use the Movie Map</p>
            <div className="mt-1.5 grid gap-1 text-[11px] text-white/45 sm:grid-cols-2">
              <p>① Search for a movie you love.</p>
              <p>② Click on any movie to explore its connections.</p>
              <p>③ Discover new movies based on genre, theme, director, cast and more.</p>
              <p>④ Click the centre poster to open its full ticket.</p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:hidden">
            {data.groups.map((g) => (
              <div key={g.id} className="rounded-2xl border border-white/8 bg-[#131211] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent/70">{g.label}</p>
                <p className="mt-1 text-[11px] text-white/35">{g.hint}</p>
                <ul className="mt-3 space-y-1.5">
                  {g.items.slice(0, 5).map((t) => (
                    <li key={`${t.type}-${t.id}`}>
                      <button onClick={() => load(t.type, t.id, true)} className="flex w-full items-center gap-2 rounded-lg p-1 text-left hover:bg-white/[0.04]">
                        <div className="h-11 w-8 shrink-0 overflow-hidden rounded border border-white/10">
                          <Poster item={t} compact sizes="32px" />
                        </div>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12px] text-white/75">{t.title}</span>
                          {t.why?.[0] && <span className="block truncate text-[10px] text-white/35">{t.why[0]}</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.groups.map((g, i) => (
              <div key={`${g.id}-list`} className="rounded-2xl border border-white/8 bg-[#121110] p-4">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: GROUP_COLORS[i % GROUP_COLORS.length] }} />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">{g.label}</p>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-white/30">{g.hint}</p>
                <ul className="mt-3 space-y-2">
                  {g.items.slice(0, 6).map((t) => (
                    <li key={`${t.type}-${t.id}`}>
                      <button
                        onClick={() => load(t.type, t.id, true)}
                        className="group flex w-full items-center gap-2 rounded-lg p-1 text-left transition hover:bg-white/[0.04]"
                      >
                        <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/10">
                          <Poster item={t} compact sizes="32px" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12px] text-white/75 group-hover:text-white">{t.title}</span>
                          {t.why?.[0] && <span className="block truncate text-[10px] text-white/35">{t.why[0]}</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function MapCanvas({ data, onSelect }: { data: Payload; onSelect: (t: TitleLite) => void }) {
  const groups = data.groups;
  const nodes: { item: MapItem; x: number; y: number; groupIndex: number }[] = [];

  groups.forEach((g, gi) => {
    const items = g.items.slice(0, 5);
    const base = (gi / groups.length) * Math.PI * 2 - Math.PI / 2;
    const spread = groups.length > 1 ? (Math.PI * 2) / groups.length / Math.max(items.length, 2) : 0.28;
    items.forEach((item, j) => {
      const angle = base + (j - (items.length - 1) / 2) * spread * 1.15;
      // Keep rings inside the canvas: at 53% the outer nodes were clipped by the
      // frame ("The Wolf of Wall Street" lost half its circle and label).
      const radius = 26 + (gi % 3) * 6 + (j % 2) * 5;
      const x = 50 + Math.cos(angle) * radius;
      const y = 50 + Math.sin(angle) * radius;
      nodes.push({
        item,
        x: Math.max(8, Math.min(92, x)),
        y: Math.max(9, Math.min(91, y)),
        groupIndex: gi,
      });
    });
  });

  return (
    <div className="relative mx-auto aspect-[16/10] w-full max-w-[1080px]">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {nodes.map((n, i) => (
          <line
            key={i}
            x1={50}
            y1={50}
            x2={n.x}
            y2={n.y}
            stroke={GROUP_COLORS[n.groupIndex % GROUP_COLORS.length]}
            strokeWidth={0.18}
            opacity={0.35}
          />
        ))}
        {[22, 32, 44].map((r) => (
          <circle key={r} cx={50} cy={50} r={r} fill="none" stroke="#ffffff" strokeWidth={0.1} opacity={0.06} />
        ))}
      </svg>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="relative w-[132px]">
          <div className="overflow-hidden rounded-2xl border border-accent/50 shadow-[0_0_60px_-10px_rgba(217,165,102,0.55)]">
            <div className="aspect-[2/3]">
              <Poster item={data.center} sizes="132px" />
            </div>
          </div>
          <p className="mt-2 text-center text-[11px] font-semibold leading-tight text-white">{data.center.title}</p>
          <p className="text-center text-[9px] uppercase tracking-wider text-accent/70">Centre of the map</p>
        </div>
      </div>

      {nodes.map((n, i) => (
        <div
          key={`${n.item.type}-${n.item.id}-${i}`}
          className="absolute"
          style={{ left: `${n.x}%`, top: `${n.y}%`, transform: "translate(-50%, -50%)" }}
        >
          <button
            onClick={() => onSelect(n.item)}
            className="group flex w-[96px] flex-col items-center gap-1 text-center"
            title={`${n.item.title} (${n.item.year ?? "—"})${n.item.why?.length ? ` — ${n.item.why.join(" · ")}` : ""}`}
          >
            <span
              className="relative block h-11 w-11 overflow-hidden rounded-full border-2 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.9)] transition duration-300 group-hover:scale-110"
              style={{ borderColor: GROUP_COLORS[n.groupIndex % GROUP_COLORS.length] }}
            >
              <Poster item={n.item} compact sizes="44px" />
            </span>
            <span className="max-w-[96px] truncate text-[9px] leading-tight text-white/55 transition group-hover:text-white">
              {n.item.title}
            </span>
            {shortReason(n.item.why) && (
              <span className="max-w-[96px] truncate text-[8.5px] leading-tight text-white/35 transition group-hover:text-white/65">
                {shortReason(n.item.why)}
              </span>
            )}
          </button>
        </div>
      ))}

      <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-[10px] text-white/40 backdrop-blur">
        <IconSparkles width={11} height={11} className="text-accent" />
        Click a node to re-centre the map
      </div>
    </div>
  );
}
