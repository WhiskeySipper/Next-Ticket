"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Section, TitleLite } from "@/lib/types";
import {
  IconBookmark,
  IconChevronRight,
  IconEye,
  IconFilm,
  IconMap,
  IconPlay,
  IconSparkles,
  IconStar,
  IconTicket,
  IconUsers,
} from "@/components/icons";
import { MiniTitleRow, TitleCard } from "@/components/title-card";
import { PosterScore } from "@/components/poster-score";
import { tmdbSrcSet } from "@/components/poster";
import { Scroller, TitleRow } from "@/components/row";
import { SectionHeading, Skeleton } from "@/components/ui";
import { useStore } from "@/components/store";
import { usePosterTint } from "@/lib/use-poster-tint";

type RowsPayload = {
  configured: boolean;
  ratingsLive: boolean;
  hero: TitleLite | null;
  sections: Section[];
};

const CHIPS = [
  { href: "/movies-like", label: "Movies Like", icon: IconFilm },
  { href: "/movie-map", label: "Movie Map", icon: IconMap },
  { href: "/mood-match", label: "Mood Match", icon: IconSparkles },
  { href: "/blend", label: "Blend", icon: IconUsers },
  { href: "/pick", label: "Pick For Me", icon: IconTicket },
];

export function DiscoverHome() {
  const [data, setData] = useState<RowsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/rows")
      .then(async (r) => {
        if (!r.ok) throw new Error("rows");
        return r.json();
      })
      .then((json: RowsPayload) => alive && setData(json))
      .catch(() => alive && setError("The projector isn't responding. Refresh to try again."));
    return () => {
      alive = false;
    };
  }, []);

  const sections = data?.sections ?? [];
  const trending = sections.find((s) => s.id === "trending") ?? sections[0];
  const popular =
    sections.find((s) => s !== trending && /popular|top/i.test(`${s.id} ${s.title}`)) ??
    sections.find((s) => s !== trending);
  const rest = sections.filter((s) => s !== trending && s !== popular);
  const comingUp = sections.find((s) => s.id === "upcoming")?.items ?? [];

  return (
    <div>
      <Hero hero={data?.hero ?? null} comingUp={comingUp} />

      <div className="mx-auto max-w-[1400px] px-4 pb-10 sm:px-6">
        {data && !data.configured && (
          <div className="mt-6 rounded-2xl border border-accent/20 bg-accent/[0.04] p-4">
            <p className="text-sm font-medium text-accent-2">Sample catalogue mode</p>
            <p className="mt-1 text-xs leading-relaxed text-white/50">
              No TMDB key is configured, so posters, cast, trailers and streaming availability come from a small
              built-in catalogue. Add{" "}
              <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[11px] text-accent">TMDB_API_KEY</code> to{" "}
              <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[11px] text-accent">.env.local</code> and
              every rail fills with live data.
            </p>
          </div>
        )}

        <div className="mt-7 space-y-9 pb-8">
          {error && (
            <div className="rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-5 text-sm text-red-200/90">{error}</div>
          )}

          {!data && !error && (
            <>
              {[0, 1].map((block) => (
                <div key={block}>
                  <Skeleton className="mb-4 h-4 w-40" />
                  <div className="no-scrollbar flex gap-4 overflow-hidden">
                    {Array.from({ length: 7 }).map((_, i) => (
                      <div key={i} className="w-[46vw] shrink-0 sm:w-[176px] lg:w-[192px]">
                        <Skeleton className="aspect-[2/3] w-full rounded-[14px]" />
                        <Skeleton className="mt-3 h-3 w-4/5" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}

          {trending && (
            <TitleRow section={trending} emoji="🔥" aside={<PickPanel />} />
          )}
          {popular && (
            <TitleRow section={popular} emoji="⭐" aside={<MapPanel />} />
          )}
          {rest.map((s) => (
            <TitleRow key={s.id} section={s} />
          ))}

          <BecauseYouWatched />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ hero */

const GENRES = [
  { label: "Action", genre: "Action", icon: IconFilm },
  { label: "Adventure", genre: "Adventure", icon: IconMap },
  { label: "Comedy", genre: "Comedy", icon: IconSparkles },
  { label: "Drama", genre: "Drama", icon: IconUsers },
  { label: "Sci-Fi", genre: "Science Fiction", icon: IconStar },
  { label: "Fantasy", genre: "Fantasy", icon: IconEye },
  { label: "Mystery", genre: "Mystery", icon: IconBookmark },
  { label: "Documentary", genre: "Documentary", icon: IconTicket },
];

function Hero({ hero, comingUp }: { hero: TitleLite | null; comingUp: TitleLite[] }) {
  const tint = usePosterTint(hero?.poster);

  return (
    <section className="relative pb-1 pt-5 sm:pt-7">
      <div className="mx-auto grid max-w-[1400px] gap-4 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_318px]">
        <div className="relative isolate overflow-hidden rounded-[20px] border border-white/[0.07] bg-ink-2">
          {hero?.backdrop ? (
            <img
              src={hero.backdrop}
              srcSet={tmdbSrcSet(hero.backdrop, [780, 1280])}
              sizes="(max-width: 1024px) 100vw, 1000px"
              alt=""
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover object-[50%_32%] opacity-70"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{ background: `radial-gradient(90% 90% at 72% 18%, ${tint.glow} 0%, #141110 72%)` }}
            />
          )}

          {/* warm film grade over the still, then ambient light just out of frame */}
          <div aria-hidden className="absolute inset-0 bg-[#2a1a0a]/40 mix-blend-multiply" />
          <div
            aria-hidden
            className="absolute inset-0"
            style={{ background: `radial-gradient(58% 78% at 84% 16%, ${tint.soft} 0%, transparent 64%)` }}
          />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,9,8,0.94)_0%,rgba(11,9,8,0.56)_46%,rgba(11,9,8,0.1)_100%)]" />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,9,8,0.28)_0%,transparent_32%,rgba(11,9,8,0.88)_100%)]" />
          <div className="grain pointer-events-none absolute inset-0 opacity-[0.28]" />

          <div className="relative flex min-h-[418px] flex-col justify-end p-6 sm:min-h-[466px] sm:p-9">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-accent-2/85">
              <IconTicket width={13} height={13} strokeWidth={1.8} /> Tonight&apos;s feature
            </p>

            <h1 className="mt-3 max-w-[15ch] font-[family-name:var(--font-display)] text-[clamp(32px,4.6vw,54px)] font-medium leading-[1.03] tracking-[-0.015em] text-white">
              {hero?.title ?? "Two tickets, one story"}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12px] text-white/55">
              {hero?.year && <span>{hero.year}</span>}
              {hero?.genres.slice(0, 2).map((g) => (
                <span key={g} className="flex items-center gap-2.5">
                  <span className="text-white/20">·</span>
                  {g}
                </span>
              ))}
              {hero && <PosterScore type={hero.type} id={hero.id} variant="inline" />}
            </div>

            <p className="mt-4 line-clamp-2 max-w-[52ch] text-[12.5px] leading-relaxed text-white/55 sm:text-[13px]">
              {hero?.overview ?? "A cinema lobby for the indecisive — find the film that fits tonight."}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {hero && (
                <Link
                  href={`/title/${hero.type}/${hero.id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#1a1206] shadow-[0_16px_40px_-22px_rgba(217,165,102,0.95)] transition hover:bg-accent-2"
                >
                  <IconPlay width={13} height={13} fill="currentColor" /> View title
                </Link>
              )}
              <Link
                href="/pick"
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-5 py-2.5 text-[12px] font-medium text-white/85 backdrop-blur transition hover:border-white/30 hover:text-white"
              >
                <IconSparkles width={13} height={13} className="text-accent" /> Pick for me
              </Link>
            </div>
          </div>
        </div>

        <aside className="hidden flex-col rounded-[20px] border border-white/[0.07] bg-[#141110] p-4 lg:flex">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">Coming up</h2>
            <Link href="/movies" className="text-[11px] text-accent/80 transition hover:text-accent">
              All
            </Link>
          </div>
          <div className="mt-3 flex flex-1 flex-col justify-center gap-1">
            {comingUp.length > 0 ? (
              comingUp.slice(0, 3).map((item) => <MiniTitleRow key={`${item.type}-${item.id}`} item={item} />)
            ) : (
              <p className="px-1 text-[12px] text-white/35">Nothing queued yet.</p>
            )}
          </div>
          <Link
            href="/movies"
            className="mt-3 flex items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-[11.5px] text-white/70 transition hover:border-accent/35 hover:text-accent"
          >
            Browse the lobby <IconChevronRight width={13} height={13} />
          </Link>
        </aside>
      </div>

      <div className="mx-auto mt-5 max-w-[1400px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/35">Find by genre</span>
          {GENRES.map((g) => (
            <Link
              key={g.genre}
              href={`/movies?genre=${encodeURIComponent(g.genre)}`}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.03] px-3.5 py-1.5 text-[11.5px] text-white/70 transition hover:border-accent/40 hover:bg-accent/[0.08] hover:text-white"
            >
              <g.icon width={12} height={12} className="text-accent/80" />
              {g.label}
            </Link>
          ))}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/35">Or start with</span>
          {CHIPS.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.03] px-3.5 py-1.5 text-[11.5px] text-white/70 transition hover:border-accent/40 hover:bg-accent/[0.08] hover:text-white"
            >
              <c.icon width={12} height={12} className="text-accent/80" />
              {c.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- advisory */

function PickPanel() {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(120%_100%_at_50%_0%,#2b2216_0%,#151311_62%,#100f0e_100%)] p-5">
      <div>
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent/85">
          <IconSparkles width={12} height={12} /> Can&apos;t decide?
        </p>
        <h3 className="mt-2 font-[family-name:var(--font-display)] text-[26px] leading-tight text-white">
          Pick for Me!
        </h3>
        <p className="mt-2 max-w-[190px] text-[12px] leading-relaxed text-white/50">
          Let us find your perfect movie!
        </p>
      </div>
      <div className="mt-5">
        <Link
          href="/pick"
          className="flex items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#171006] transition hover:bg-accent-2"
        >
          Pick my movie <IconTicket width={13} height={13} />
        </Link>
        <div className="mt-4 flex justify-center">
          <PopcornArt />
        </div>
      </div>
    </div>
  );
}

function MapPanel() {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(120%_100%_at_50%_0%,#261c12_0%,#141210_60%,#100f0e_100%)] p-5">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent/85">Explore with</p>
        <h3 className="mt-2 font-[family-name:var(--font-display)] text-[24px] leading-tight text-white">Movie Map</h3>
        <p className="mt-2 max-w-[190px] text-[12px] leading-relaxed text-white/50">
          Discover connected movies visually!
        </p>
      </div>
      <div className="relative mt-4 h-[86px]">
        <div className="absolute inset-0 rounded-xl bg-[radial-gradient(70%_70%_at_50%_50%,rgba(217,165,102,0.16),transparent_70%)]" />
        <div className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/60 bg-[#171310]" />
        <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
        {[
          "left-3 top-2",
          "right-4 top-4",
          "left-6 bottom-1",
          "right-2 bottom-2",
          "right-1/2 top-0",
        ].map((pos, i) => (
          <span
            key={pos}
            className={`absolute ${pos} h-5 w-5 rounded-full border border-white/25 bg-white/[0.06]`}
            style={{ animationDelay: `${i * 0.4}s` }}
          />
        ))}
      </div>
      <Link
        href="/movie-map"
        className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-accent/60 px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-accent transition hover:bg-accent hover:text-[#171006]"
      >
        Open Map →
      </Link>
    </div>
  );
}

function PopcornArt() {
  return (
    <div className="relative h-[62px] w-[86px]">
      <div className="absolute inset-x-2 bottom-0 h-[44px] overflow-hidden rounded-b-[10px] rounded-t-[4px] bg-[repeating-linear-gradient(90deg,#f4efe3_0_8px,#d8443a_8px_16px)]" />
      <div className="absolute inset-x-1 bottom-[42px] flex justify-between">
        {Array.from({ length: 7 }).map((_, i) => (
          <span
            key={i}
            className="h-3 w-3 rounded-full bg-[#f7f0dc] shadow-[inset_0_-2px_0_rgba(0,0,0,0.12)]"
            style={{ transform: `translateY(${i % 2 ? -3 : 0}px)` }}
          />
        ))}
      </div>
      <span className="absolute -right-1 bottom-1 h-6 w-6 rounded-full bg-[#0d0d0d]/80" />
    </div>
  );
}

/* ------------------------------------------------------------ your shelf */

function BecauseYouWatched() {
  const { state, ready } = useStore();
  const [items, setItems] = useState<TitleLite[]>([]);
  const seed = state.recent[0];

  useEffect(() => {
    if (!seed) return;
    let alive = true;
    fetch(`/api/similar?type=${seed.type}&id=${seed.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { items?: TitleLite[] } | null) => {
        if (alive && json?.items) setItems(json.items.slice(0, 14));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [seed?.key]);

  if (!ready || !seed || items.length === 0) return null;

  return (
    <section className="anim-fade-up">
      <SectionHeading
        eyebrow="For you"
        title={`Because you watched ${seed.title}`}
        blurb="Pulled from your own recent tickets — same DNA, different story."
        href={`/movies-like?type=${seed.type}&id=${seed.id}`}
        linkLabel="Tune the matches"
      />
      <Scroller>
        {items.map((item) => (
          <div key={`${item.type}-${item.id}`} className="snap-start">
            <TitleCard item={item} />
          </div>
        ))}
      </Scroller>
    </section>
  );
}
