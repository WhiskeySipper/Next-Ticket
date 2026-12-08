"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Section, TitleLite } from "@/lib/types";
import { IconChevronRight, IconFilm, IconTicket } from "@/components/icons";
import { Poster } from "@/components/poster";
import { PosterScore } from "@/components/poster-score";
import { Scroller } from "@/components/row";
import { Skeleton } from "@/components/ui";
import { useStore } from "@/components/store";

export type RowsPayload = {
  configured: boolean;
  ratingsLive: boolean;
  hero: TitleLite | null;
  sections: Section[];
};

/** Keep the home lobby focused; the full catalogue stays in Browse. */
const FEATURED = ["trending", "date", "comfort", "hidden"];

export function DiscoverHome({ initial }: { initial: RowsPayload | null }) {
  const [data, setData] = useState<RowsPayload | null>(initial);
  const [error, setError] = useState<string | null>(null);

  // The lobby is server-rendered; this fetch is only the fallback when the
  // server could not load it, which keeps the skeleton and error banner alive.
  useEffect(() => {
    if (initial) return;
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
  }, [initial]);

  const sections = data?.sections ?? [];
  const featured = FEATURED.map((id) => sections.find((s) => s.id === id)).filter(
    (s): s is Section => Boolean(s),
  );

  return (
    <div>
      <HomeHero />

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        {error && (
          <div className="mt-8 rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-5 text-sm text-red-200/90">
            {error}
          </div>
        )}

        {!data && !error && <HomeSkeleton />}

        {data && (
          <>
            {!data.configured && (
              <div className="mt-6 rounded-2xl border border-accent/20 bg-accent/[0.04] p-4">
                <p className="text-sm font-medium text-accent-2">Sample catalogue mode</p>
                <p className="mt-1 text-xs leading-relaxed text-white/50">
                  No TMDB key is configured, so posters, cast, trailers and streaming availability come from a small
                  built-in catalogue. Add{" "}
                  <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[11px] text-accent">TMDB_API_KEY</code>{" "}
                  to{" "}
                  <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[11px] text-accent">.env.local</code>{" "}
                  and every rail fills with live data.
                </p>
              </div>
            )}

            <div className="mt-8 space-y-8 pb-16 sm:mt-9 sm:space-y-10 sm:pb-20">
              {[...featured].map((section) => (
                <HomeRail key={section.id} section={section} />
              ))}
              <BecauseYouWatched />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- hero */

function HomeHero() {
  return (
    <section className="relative -mt-16 flex min-h-[500px] flex-col justify-end overflow-hidden sm:min-h-[560px] lg:min-h-[590px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero-cinema.svg"
        alt=""
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover object-[60%_center]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,7,6,0.64)_0%,rgba(9,7,6,0.08)_28%,rgba(9,7,6,0.28)_56%,#0d0b09_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(9,7,6,0.88)_0%,rgba(9,7,6,0.52)_36%,rgba(9,7,6,0.05)_76%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(65%_70%_at_76%_38%,rgba(245,170,53,0.22),transparent_66%)]" />
      <div className="grain pointer-events-none absolute inset-0 opacity-[0.22]" />

      <div className="relative mx-auto w-full max-w-[1400px] px-4 pb-12 pt-24 sm:px-6 sm:pb-16 sm:pt-28">
        <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.27em] text-accent-2">
          <IconTicket width={12} height={12} /> Next Ticket · Admit two
        </p>

        <h1 className="mt-3 font-[family-name:var(--font-display)] text-[clamp(42px,7.1vw,82px)] leading-[0.96] tracking-[-0.035em] text-[#fff8ed]">
          Tonight deserves
          <span className="block italic text-accent-2">a good story.</span>
        </h1>

        <p className="mt-3 max-w-md text-[14px] leading-relaxed text-white/70 sm:text-[15px]">
          Find the film you&apos;ll both love.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <Link
            href="/pick"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-[#1a1206] shadow-[0_12px_34px_-17px_rgba(217,165,102,0.95)] transition hover:bg-accent-2 sm:px-6"
          >
            <IconTicket width={13} height={13} /> Pick Our Movie
          </Link>
          <Link
            href="/movies"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#17120d]/55 px-5 py-3 text-[11px] font-medium uppercase tracking-[0.08em] text-white/90 backdrop-blur-md transition hover:border-accent/60 hover:text-accent-2 sm:px-6"
          >
            <IconFilm width={13} height={13} /> Explore Films
          </Link>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- rails */

function RailHeading({
  title,
  blurb,
  href,
  linkLabel = "See all",
}: {
  title: string;
  blurb?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="font-[family-name:var(--font-display)] text-[22px] leading-[1.1] tracking-[-0.01em] text-white sm:text-[28px]">
          {title}
        </h2>
        {blurb && <p className="mt-1 text-[11.5px] leading-relaxed text-white/40 sm:text-[12.5px]">{blurb}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-1 pb-1 text-[11px] text-white/40 transition hover:text-accent"
        >
          {linkLabel}
          <IconChevronRight width={11} height={11} className="transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function HomeRail({ section }: { section: Section }) {
  if (!section.items.length) return null;

  return (
    <section>
      <RailHeading title={section.title} blurb={section.blurb} href={section.href} />
      <Scroller className="mt-4">
        {section.items.map((item) => (
          <RailCard key={`${item.type}-${item.id}`} item={item} />
        ))}
      </Scroller>
    </section>
  );
}

function RailCard({ item }: { item: TitleLite }) {
  return (
    <Link
      href={`/title/${item.type}/${item.id}`}
      className="poster-card group relative block w-[42vw] shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-accent/70 sm:w-[168px] lg:w-[184px]"
    >
      <div className="poster-tile relative aspect-[2/3] overflow-hidden rounded-[10px] border border-white/[0.08] bg-card">
        <div className="poster-art absolute inset-0">
          <Poster item={item} sizes="(max-width: 640px) 42vw, (max-width: 1024px) 168px, 184px" />
        </div>

        <div className="pointer-events-none absolute inset-0 z-10 -translate-x-[130%] bg-[linear-gradient(115deg,transparent_38%,rgba(255,224,170,0.12)_50%,transparent_62%)] transition-transform duration-[900ms] ease-out group-hover:translate-x-[130%]" />
        <div className="poster-veil pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(9,7,6,0.55)_70%,rgba(9,7,6,0.92)_100%)]" />

        <div className="absolute left-2 top-2 z-20">
          <PosterScore type={item.type} id={item.id} />
        </div>

        <div className="poster-reveal absolute inset-x-0 bottom-0 p-3">
          <p className="line-clamp-2 text-[12.5px] font-semibold leading-tight text-white">{item.title}</p>
          <p className="mt-0.5 text-[10px] text-white/55">
            {item.year ?? "—"}
            {item.genres[0] ? ` · ${item.genres[0]}` : ""}
          </p>
        </div>
      </div>
    </Link>
  );
}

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
    <section>
      <RailHeading
        title={`Because you watched ${seed.title}`}
        blurb="Pulled from your recent tickets — same DNA, different story."
        href={`/movies-like?type=${seed.type}&id=${seed.id}`}
        linkLabel="Tune the matches"
      />
      <Scroller className="mt-4">
        {items.map((item) => (
          <RailCard key={`${item.type}-${item.id}`} item={item} />
        ))}
      </Scroller>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div className="mt-8 sm:mt-10">
      <div className="flex items-center gap-4 border-t border-white/10 pt-4">
        <Skeleton className="h-2.5 w-28" />
        <Skeleton className="h-px flex-1" />
        <Skeleton className="h-2.5 w-20" />
      </div>

      <div className="mt-8 space-y-9">
        {[0, 1, 2].map((block) => (
          <div key={block}>
            <Skeleton className="h-6 w-44" />
            <Skeleton className="mt-2 h-3 w-56" />
            <div className="no-scrollbar mt-4 flex gap-4 overflow-hidden">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="w-[42vw] shrink-0 sm:w-[168px] lg:w-[184px]">
                  <Skeleton className="aspect-[2/3] w-full rounded-[10px]" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
