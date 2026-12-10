"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { TitleLite } from "@/lib/types";
import { IconFilm, IconSparkles, IconStar } from "./icons";
import { Poster } from "./poster";
import { PosterScore } from "./poster-score";
import { ScreenIntro } from "./screen-intro";
import type { GlobeAnchor } from "./world/globe";
import {
  COUNTRIES,
  COUNTRY_BY_CODE,
  WORLD_GENRES,
  WORLD_LANGUAGES,
  WORLD_SORTS,
  type FilmCountry,
  type WorldSort,
} from "@/lib/world-countries";

type WorldPayload = {
  configured: boolean;
  country?: string;
  items: TitleLite[];
  popular: TitleLite[];
  gems: TitleLite[];
};

// three.js is ~600 KB of JavaScript; it loads as its own chunk so the page's
// own markup paints before the globe is parsed.
const WorldGlobe = dynamic(() => import("./world/globe").then((m) => m.WorldGlobe), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
    </div>
  ),
});

const LANG_LABEL: Record<string, string> = Object.fromEntries(WORLD_LANGUAGES.map((l) => [l.code, l.label]));

const SUGGESTED = ["KR", "JP", "FR", "IN", "IT", "NG", "BR", "US"];

const fade = "transition-opacity duration-300";

export function WorldMoviesView() {
  const [mounted, setMounted] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [sort, setSort] = useState<WorldSort>("popular");
  const [genre, setGenre] = useState("");
  const [lang, setLang] = useState("");

  const [data, setData] = useState<WorldPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [globeReady, setGlobeReady] = useState(false);

  const anchor = useRef<GlobeAnchor>({ x: 0, y: 0, visible: false });
  const stageRef = useRef<HTMLDivElement>(null);
  const clusterRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);

  const country = selected ? COUNTRY_BY_CODE.get(selected) ?? null : null;
  const active = data?.items ?? [];

  // Clear the old shelf in the same event as the new pick, so a frame never
  // shows the previous country's posters around the new one. Re-picking the
  // same country is a no-op (there is no new request to clear the loading veil).
  const selectCountry = (code: string | null) => {
    if (code === selected) return;
    setSelected(code);
    setData(null);
    setFailed(false);
    setLoading(Boolean(code));
  };

  useEffect(() => setMounted(true), []);

  // The intro lifts only once the 3D globe has drawn, so the first thing seen
  // is the finished page, not a spinner.
  useEffect(() => {
    if (!mounted || globeReady) return;
    const id = window.setInterval(() => {
      if (stageRef.current?.querySelector("canvas")) {
        setGlobeReady(true);
        window.clearInterval(id);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [mounted, globeReady]);

  useEffect(() => {
    if (!selected) {
      setData(null);
      setFailed(false);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    // Drop the previous country's shelf before the new one arrives, otherwise
    // its posters hang around the newly picked country while the request runs.
    setData(null);
    setLoading(true);
    setFailed(false);
    const params = new URLSearchParams({ code: selected, sort });
    if (genre) params.set("genre", genre);
    if (lang) params.set("lang", lang);

    fetch(`/api/world?${params.toString()}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("world"))))
      .then((json: WorldPayload) => setData(json))
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setData({ configured: false, items: [], popular: [], gems: [] });
          setFailed(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [selected, sort, genre, lang]);

  // Poster fan: cards ride the projected country point and stay inside the stage.
  useEffect(() => {
    const stage = stageRef.current;
    const cluster = clusterRef.current;
    if (!stage || !cluster) return;

    // No posters, no loop: don't hold a frame callback (or the observers) until
    // a country actually has films to hang.
    if (active.length === 0) {
      cluster.style.opacity = "0";
      lineRefs.current.forEach((line) => line?.setAttribute("opacity", "0"));
      return;
    }

    // Stage size and the mobile breakpoint are measured here and on resize, not
    // on every frame — reading clientWidth inside a frame forces a layout pass.
    const size = { w: stage.clientWidth, h: stage.clientHeight };
    const watchSize = new ResizeObserver(() => {
      size.w = stage.clientWidth;
      size.h = stage.clientHeight;
    });
    watchSize.observe(stage);

    const compactQuery = window.matchMedia("(max-width: 1023px)");
    let compact = compactQuery.matches;
    const onCompact = () => {
      compact = compactQuery.matches;
    };
    compactQuery.addEventListener("change", onCompact);

    let shown = false;
    let raf = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const point = anchor.current;
      const cards = cardRefs.current.filter(Boolean) as HTMLDivElement[];
      const onScreen = Boolean(selected) && point.visible && !compact && cards.length > 0;

      if (!onScreen) {
        if (shown) {
          shown = false;
          cluster.style.opacity = "0";
          lineRefs.current.forEach((line) => line?.setAttribute("opacity", "0"));
        }
        return;
      }

      shown = true;
      cluster.style.opacity = "1";
      const { w, h } = size;
      const cardW = 118;
      const cardH = 178;
      const spacing = 104;
      const below = point.y < h * 0.58;
      const mid = (cards.length - 1) / 2;

      cards.forEach((el, i) => {
        const o = i - mid;
        const lift = Math.abs(o) * 34;
        const x = Math.min(Math.max(point.x + o * spacing, cardW / 2 + 10), w - cardW / 2 - 10);
        const y = below
          ? Math.min(point.y + 128 + lift, h - cardH / 2 - 10)
          : Math.max(point.y - 128 - lift, cardH / 2 + 10);
        const rot = o * 5;
        el.style.transform = `translate3d(${x - cardW / 2}px, ${y - cardH / 2}px, 0) rotate(${rot}deg)`;
        const line = lineRefs.current[i];
        if (line) {
          line.setAttribute("x1", String(point.x));
          line.setAttribute("y1", String(point.y));
          line.setAttribute("x2", String(x));
          line.setAttribute("y2", String(below ? y - cardH / 2 : y + cardH / 2));
          line.setAttribute("opacity", "0.75");
        }
      });
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      watchSize.disconnect();
      compactQuery.removeEventListener("change", onCompact);
    };
  }, [selected, active.length]);

  const hoverCountry = hovered ? COUNTRY_BY_CODE.get(hovered) : null;
  const label = hoverCountry ?? country;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-16 pt-5 sm:px-6">
      <ScreenIntro ready={mounted && globeReady} label="Movie Globe" art="globe" />

      <header className="max-w-3xl">
        <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-accent/80">
          <IconFilm width={13} height={13} /> Movie Globe
        </p>
        {/* The visible headline was removed for space; screen readers and search
            still get a page heading. sr-only keeps it out of the layout. */}
        <h1 className="sr-only">Movie Globe — films by production country</h1>
      </header>

      {/* filters */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {WORLD_SORTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSort(s.id)}
            aria-pressed={sort === s.id}
            className={`rounded-full border px-3.5 py-1.5 text-[11.5px] font-medium transition ${
              sort === s.id
                ? "border-accent/45 bg-accent/[0.12] text-accent-2"
                : "border-white/[0.09] bg-white/[0.03] text-white/60 hover:border-accent/30 hover:text-white"
            }`}
          >
            {s.label}
          </button>
        ))}

        <span className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />

        <label className="inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1 text-[11.5px] text-white/60">
          <span className="text-white/35">Genre</span>
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="bg-transparent text-[11.5px] text-white/80 outline-none [&>option]:bg-[#151210]"
          >
            <option value="">Any</option>
            {WORLD_GENRES.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </label>

        <label className="inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1 text-[11.5px] text-white/60">
          <span className="text-white/35">Language</span>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="bg-transparent text-[11.5px] text-white/80 outline-none [&>option]:bg-[#151210]"
          >
            <option value="">Any</option>
            {WORLD_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* globe */}
        <section className="min-w-0">
          <div
            ref={stageRef}
            className="relative h-[440px] overflow-hidden rounded-[20px] border border-white/[0.07] bg-[radial-gradient(70%_70%_at_50%_45%,#171310_0%,#0b0908_72%)] sm:h-[520px] lg:h-[clamp(360px,calc(100dvh-170px),720px)]"
          >
            <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_10%,rgba(245,170,53,0.09),transparent_65%)]" />

            <div className="absolute inset-0 touch-none">
              {mounted && (
                <WorldGlobe
                  selected={selected}
                  hovered={hovered}
                  onHover={setHovered}
                  onSelect={selectCountry}
                  anchor={anchor}
                />
              )}
            </div>

            {/* hover label */}
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-black/45 px-3 py-1.5 text-[11px] text-white/70 backdrop-blur">
                {label ? (
                  <>
                    <span className="mr-1.5">{label.flag}</span>
                    {label.name}
                  </>
                ) : (
                  <span className="text-white/40">Tap a country · drag to spin</span>
                )}
              </span>
              {selected && (
                <button
                  type="button"
                  onClick={() => selectCountry(null)}
                  className="pointer-events-auto rounded-full border border-accent/30 bg-accent/[0.1] px-3 py-1.5 text-[11px] text-accent-2 transition hover:border-accent/60"
                >
                  Clear
                </button>
              )}
            </div>

            {/* connector lines */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
              {active.slice(0, 5).map((item, i) => (
                <line
                  key={`line-${item.type}-${item.id}`}
                  ref={(el) => {
                    lineRefs.current[i] = el;
                  }}
                  x1="0" y1="0" x2="0" y2="0"
                  stroke="#f5aa35"
                  strokeWidth="1.2"
                  strokeDasharray="3 5"
                  opacity="0"
                />
              ))}
            </svg>

            {/* poster fan (desktop) */}
            <div ref={clusterRef} className={`pointer-events-none absolute inset-0 ${fade}`} style={{ opacity: 0 }}>
              {active.slice(0, 5).map((item, i) => (
                <div
                  key={`${item.type}-${item.id}`}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  className="pointer-events-auto absolute left-0 top-0 w-[118px] will-change-transform"
                  style={{ transform: "translate3d(-999px,-999px,0)" }}
                >
                  <WorldPoster item={item} />
                </div>
              ))}
            </div>

            {/* loading veil */}
            {(loading || !mounted) && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[#0b0908]/55 backdrop-blur-[2px]">
                <div className="flex flex-col items-center gap-3">
                  <span className="h-9 w-9 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
                  <p className="text-[11px] uppercase tracking-[0.24em] text-white/40">
                    {mounted ? "Reading the country's films" : "Plotting the world's cinemas"}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* the full shelf for the chosen country */}
          <div className="mt-4">
            {active.length > 0 ? (
              <>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                  Also from {country?.name ?? "this country"}
                </p>
                <div className="no-scrollbar mt-2 -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                  {active.map((item) => (
                    <div key={`${item.type}-${item.id}`} className="w-[118px] shrink-0">
                      <WorldPoster item={item} />
                    </div>
                  ))}
                </div>
              </>
            ) : loading && selected ? (
              <>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                  Also from {country?.name ?? "this country"}
                </p>
                <div className="no-scrollbar -mx-1 mt-2 flex gap-3 overflow-hidden px-1 pb-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="w-[118px] shrink-0">
                      <div className="skeleton aspect-[2/3] rounded-lg" />
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="rounded-xl border border-dashed border-white/10 px-4 py-5 text-center text-[12px] text-white/35">
                Pick a country on the globe to see what it made.
              </p>
            )}
          </div>

          {failed && (
            <p className="mt-3 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3 text-[12px] text-red-200/90">
              The world desk couldn&apos;t reach the film catalogue. Try another country.
            </p>
          )}
        </section>

        {/* country panel */}
        <aside className="min-w-0">
          <div className="rounded-[20px] border border-white/[0.07] bg-[#121110] p-5">
            {country ? (
              <CountryPanel country={country} data={data} loading={loading} />
            ) : (
              <EmptyPanel onPick={selectCountry} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ poster */

function WorldPoster({ item }: { item: TitleLite }) {
  const language = item.originalLanguage ? LANG_LABEL[item.originalLanguage] ?? item.originalLanguage.toUpperCase() : null;

  return (
    <Link
      href={`/title/${item.type}/${item.id}`}
      prefetch={false}
      className="group/poster block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
    >
      <div className="poster-tile relative aspect-[2/3] overflow-hidden rounded-lg border border-white/10 bg-card">
        <div className="poster-art absolute inset-0">
          <Poster item={item} sizes="140px" />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(9,7,6,0.75)_100%)] opacity-0 transition-opacity duration-300 group-hover/poster:opacity-100 group-focus-within/poster:opacity-100" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-1 p-2 opacity-0 transition duration-300 group-hover/poster:translate-y-0 group-hover/poster:opacity-100 group-focus-within/poster:translate-y-0 group-focus-within/poster:opacity-100">
          <p className="line-clamp-2 text-[11.5px] font-semibold leading-tight text-white">{item.title}</p>
          <p className="mt-0.5 text-[10px] text-white/60">
            {item.year ?? "—"}
            {language ? ` · ${language}` : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[9.5px]">
            <PosterScore type={item.type} id={item.id} vote={item.vote} releaseDate={item.releaseDate} variant="inline" />
            {item.vote !== null && (
              <span className="inline-flex items-center gap-0.5 text-white/50">
                <span className="text-white/25">·</span>
                {item.vote.toFixed(1)}
                <span className="text-[7.5px] uppercase tracking-[0.08em] text-white/35">TMDB</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------ panels */

function CountryPanel({
  country,
  data,
  loading,
}: {
  country: FilmCountry;
  data: WorldPayload | null;
  loading: boolean;
}) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <span className="text-[30px] leading-none">{country.flag}</span>
        <div className="min-w-0">
          <h2 className="font-[family-name:var(--font-display)] text-[22px] leading-tight text-white">{country.name}</h2>
          <p className="text-[11px] uppercase tracking-[0.16em] text-white/35">{country.region} · Production country</p>
        </div>
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-white/50">{country.highlights}</p>

      <PanelList
        title="Popular here"
        items={data?.popular ?? []}
        loading={loading}
      />
      <PanelList
        title="Hidden gems"
        items={data?.gems ?? []}
        loading={loading}
        accent
      />

      {data && data.configured === false && (
        <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-[11.5px] leading-relaxed text-white/40">
          No TMDB key is configured, so this country has no catalogue to show yet.
        </p>
      )}
    </div>
  );
}

function PanelList({
  title,
  items,
  loading,
  accent,
}: {
  title: string;
  items: TitleLite[];
  loading: boolean;
  accent?: boolean;
}) {
  return (
    <div className="mt-5">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
        {accent && <IconSparkles width={10} height={10} className="text-accent/80" />}
        {title}
      </p>
      <div className="mt-2 space-y-1">
        {loading && items.length === 0
          ? Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
                <span className="skeleton h-[52px] w-[36px] rounded" />
                <span className="flex-1">
                  <span className="skeleton block h-2.5 w-3/4 rounded" />
                  <span className="skeleton mt-1.5 block h-2 w-1/3 rounded" />
                </span>
              </div>
            ))
          : items.map((item) => (
              <Link
                key={`${item.type}-${item.id}`}
                href={`/title/${item.type}/${item.id}`}
                prefetch={false}
                className="group flex items-center gap-2.5 rounded-lg px-1 py-1.5 transition hover:bg-white/[0.04]"
              >
                <span className="h-[52px] w-[36px] shrink-0 overflow-hidden rounded border border-white/10">
                  <Poster item={item} compact sizes="36px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] text-white/85 transition group-hover:text-accent">
                    {item.title}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-white/35">
                    {item.year ?? "—"}
                    {item.vote !== null && (
                      <span className="inline-flex items-center gap-0.5">
                        <IconStar width={8} height={8} className="text-accent/70" fill="currentColor" />
                        {item.vote.toFixed(1)}
                        <span className="uppercase tracking-[0.06em]">TMDB</span>
                      </span>
                    )}
                  </span>
                </span>
              </Link>
            ))}
        {!loading && items.length === 0 && (
          <p className="px-1 text-[11.5px] text-white/30">Nothing in this shelf for the current filters.</p>
        )}
      </div>
    </div>
  );
}

function EmptyPanel({ onPick }: { onPick: (code: string) => void }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Pick a country</p>
      <h2 className="mt-2 font-[family-name:var(--font-display)] text-[22px] leading-tight text-white">
        Somewhere on the globe is tonight&apos;s film.
      </h2>
      <p className="mt-2 text-[12px] leading-relaxed text-white/45">
        Countries with a rich film history are highlighted as you hover. Select one to fly there and hang its posters
        around the region.
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {SUGGESTED.map((code) => {
          const c = COUNTRY_BY_CODE.get(code) ?? COUNTRIES[0];
          return (
            <button
              key={code}
              type="button"
              onClick={() => onPick(code)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-white/70 transition hover:border-accent/40 hover:bg-accent/[0.08] hover:text-white"
            >
              <span>{c.flag}</span>
              {c.name}
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-[11px] leading-relaxed text-white/30">
        Countries and borders from Natural Earth · films by production country from TMDB.
      </p>
    </div>
  );
}
