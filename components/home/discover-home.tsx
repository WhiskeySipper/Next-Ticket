"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Section, TitleLite } from "@/lib/types";
import { IconChevronRight, IconFilm, IconMap, IconSearch, IconTicket, IconUsers } from "@/components/icons";
import { Poster } from "@/components/poster";
import { PosterScore } from "@/components/poster-score";
import { Scroller } from "@/components/row";
import { Skeleton } from "@/components/ui";
import { INTRO_ART_KEY, PageIntro } from "@/components/screen-intro";
import { HeroScreenTrailer } from "@/components/home/hero-screen-trailer";
import { useStore } from "@/components/store";
import { useIdentity } from "@/components/identity";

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

  // A plain visit opens with the ticket; the Discover tab opens with the
  // magnifier, which the nav flags as it is tapped.
  const [introArt] = useState<"ticket" | "discover">(() => {
    if (typeof window === "undefined") return "ticket";
    try {
      const wanted = window.sessionStorage.getItem(INTRO_ART_KEY);
      window.sessionStorage.removeItem(INTRO_ART_KEY);
      return wanted === "discover" ? "discover" : "ticket";
    } catch {
      return "ticket";
    }
  });

  const sections = data?.sections ?? [];
  const featured = FEATURED.map((id) => sections.find((s) => s.id === id)).filter(
    (s): s is Section => Boolean(s),
  );

  return (
    <div className="bg-[#120d09] pb-8">
      <PageIntro label={introArt === "discover" ? "Discover" : "Next Ticket"} art={introArt} />

      <HomeHero />

      <div className="mx-auto max-w-[1400px] px-4 sm:px-5 lg:px-6">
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

            <div className="mt-4 space-y-5 pb-8 sm:mt-7 sm:space-y-8 sm:pb-12">
              <RecommendedRail />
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
  const router = useRouter();
  const [query, setQuery] = useState("");

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const value = query.trim();
    if (!value) return;
    router.push(`/search?q=${encodeURIComponent(value)}`);
  };

  return (
    <section className="relative flex min-h-[132px] flex-col justify-end overflow-hidden sm:min-h-[280px] lg:min-h-[340px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero-cinema.svg"
        alt=""
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover object-[58%_48%]"
      />
      <HeroScreenTrailer videoId="fk0JHh1P9H0" title="Bethlehem Kudumba Unit trailer" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,10,7,0.12)_0%,rgba(15,10,7,0.18)_50%,#120d09_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(12,8,6,0.92)_0%,rgba(17,11,7,0.74)_30%,rgba(17,11,7,0.16)_78%)]" />
      <div className="grain pointer-events-none absolute inset-0 opacity-[0.12]" />

      {/* Above the trailer: the words stay readable even where they cross it. */}
      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 pb-3 pt-2 sm:px-6 sm:pb-7 sm:pt-20 lg:pb-9">
        <p className="flex items-center gap-1.5 text-[7px] font-semibold uppercase tracking-[0.2em] text-accent-2 sm:text-[9px] sm:tracking-[0.25em]">
          <IconTicket width={10} height={10} /> Next Ticket · Admit two
        </p>

        <h1 className="mt-1 font-[family-name:var(--font-display)] text-[clamp(22px,3.5vw,48px)] leading-[0.92] tracking-[-0.035em] text-[#fff4e5]">
          Tonight deserves
          <span className="block italic text-accent-2">a good story.</span>
        </h1>

        <p className="mt-1 max-w-md text-[8px] leading-snug text-white/70 sm:mt-2 sm:text-[12px]">
          Find the film you&apos;ll both love.
        </p>

        <form
          onSubmit={submitSearch}
          className="christmas-search relative mt-2 flex max-w-md items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 backdrop-blur transition hover:border-accent/50 sm:mt-3 sm:px-4 sm:py-2"
        >
          <IconSearch width={14} height={14} className="text-white/55" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies, shows, people..."
            aria-label="Search movies, shows, people"
            className="flex-1 bg-transparent text-[10px] text-white outline-none placeholder:text-white/35 sm:text-[12px]"
          />
          <button type="submit" className="text-[9px] font-semibold uppercase tracking-[0.12em] text-accent-2 sm:text-[10px]">
            Search
          </button>
        </form>

        <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:mt-3 sm:gap-2">
          <Link
            href="/pick"
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-2.5 text-[10.5px] font-bold uppercase tracking-[0.04em] text-[#1a1206] shadow-[0_8px_24px_-14px_rgba(217,165,102,0.85)] transition hover:bg-accent-2 sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-[9px]"
          >
            <IconTicket width={12} height={12} className="sm:h-[9px] sm:w-[9px]" /> Pick For Me
          </Link>
          <Link
            href="/blend"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3 py-2.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-white/90 backdrop-blur transition hover:border-accent/60 hover:text-accent-2 sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-[9px]"
          >
            <IconUsers width={12} height={12} className="sm:h-[9px] sm:w-[9px]" /> Blend
          </Link>
          <Link
            href="/movies-like"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3 py-2.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-white/90 backdrop-blur transition hover:border-accent/60 hover:text-accent-2 sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-[9px]"
          >
            <IconFilm width={12} height={12} className="sm:h-[9px] sm:w-[9px]" /> Movies Like
          </Link>
          <Link
            href="/movie-map"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3 py-2.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-white/90 backdrop-blur transition hover:border-accent/60 hover:text-accent-2 sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-[9px]"
          >
            <IconMap width={12} height={12} className="sm:h-[9px] sm:w-[9px]" /> Movie Map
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
        <h2 className="font-[family-name:var(--font-display)] text-[15px] leading-[1.05] tracking-[-0.01em] text-[#f4e8d7] sm:text-[20px]">
          {title}
        </h2>
        {blurb && <p className="mt-0.5 text-[8px] leading-snug text-white/45 sm:text-[10px]">{blurb}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-0.5 pb-0.5 text-[8px] text-white/45 transition hover:text-accent sm:text-[9px]"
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
      <Scroller className="home-scroller mt-2 gap-2 sm:mt-3 sm:gap-3">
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
      prefetch={false}
      className="poster-card group relative block w-[18vw] min-w-[52px] max-w-[82px] shrink-0 snap-start outline-none focus-visible:ring-2 focus-visible:ring-accent/70 sm:w-[116px] sm:max-w-none lg:w-[140px]"
    >
      <div className="poster-tile relative aspect-[0.72] overflow-hidden rounded-[5px] border border-white/[0.08] bg-card sm:rounded-[8px]">
        <div className="poster-art absolute inset-0">
          <Poster item={item} sizes="(max-width: 640px) 18vw, (max-width: 1024px) 116px, 140px" />
        </div>

        <div className="poster-veil pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(9,7,6,0.55)_70%,rgba(9,7,6,0.92)_100%)]" />

        <div className="absolute left-1 top-1 z-20 sm:left-2 sm:top-2">
          <PosterScore type={item.type} id={item.id} vote={item.vote} releaseDate={item.releaseDate} />
        </div>

        <div className="poster-reveal absolute inset-x-0 bottom-0 p-1.5 sm:p-2.5">
          <p className="line-clamp-2 text-[8px] font-semibold leading-tight text-white sm:text-[10px]">{item.title}</p>
          <p className="mt-0.5 text-[7px] text-white/55 sm:text-[8px]">
            {item.year ?? "—"}
            {item.genres[0] ? ` · ${item.genres[0]}` : ""}
          </p>
        </div>
      </div>
    </Link>
  );
}

/** Built rails are kept per profile for a day, so a repeat visit skips the work. */
const RECO_CACHE_MS = 24 * 60 * 60 * 1000;

/**
 * Hearts drive this rail. The three newest likes from the current profile seed
 * the same engine as Movies Like; a title two seeds agree on climbs the rail.
 * The result is cached for that profile, keyed by those seeds.
 */
function RecommendedRail() {
  const { state, ready } = useStore();
  const { identity, ready: identityReady } = useIdentity();
  const [items, setItems] = useState<TitleLite[]>([]);
  const likes = state.likes;
  const who = identity?.who ?? "Guest";
  // Only the newest three likes seed the rail, and the joined keys keep the
  // effect from running again on every render.
  const seedKeys = likes
    .slice(0, 3)
    .map((l) => `${l.type}-${l.id}`)
    .join(",");

  useEffect(() => {
    // The profile has to be known before its cache can be read or written.
    if (!identityReady) return;
    if (!ready || !seedKeys) {
      setItems([]);
      return;
    }

    const cacheKey = `next-ticket.reco.v1.${who.toLowerCase()}`;
    try {
      const raw = window.localStorage.getItem(cacheKey);
      if (raw) {
        const saved = JSON.parse(raw) as { seeds?: string; items?: TitleLite[]; at?: number };
        const fresh = typeof saved.at === "number" && Date.now() - saved.at < RECO_CACHE_MS;
        if (fresh && saved.seeds === seedKeys && saved.items?.length) {
          setItems(saved.items);
          return;
        }
      }
    } catch {
      /* storage blocked — build the rail as usual */
    }

    const seeds = seedKeys.split(",");
    const seen = new Set(seeds);
    let alive = true;

    Promise.all(
      seeds.map((key) => {
        const [type, id] = key.split("-");
        return fetch(`/api/similar?type=${type}&id=${id}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
      }),
    )
      .then((parts: ({ items?: TitleLite[] } | null)[]) => {
        if (!alive) return;
        const hits = new Map<string, { item: TitleLite; n: number }>();
        for (const part of parts) {
          for (const item of part?.items ?? []) {
            const key = `${item.type}-${item.id}`;
            if (seen.has(key)) continue;
            const hit = hits.get(key);
            if (hit) hit.n += 1;
            else hits.set(key, { item, n: 1 });
          }
        }
        const ranked = [...hits.values()]
          .sort((a, b) => b.n - a.n || (b.item.vote ?? 0) - (a.item.vote ?? 0))
          .slice(0, 14)
          .map((hit) => hit.item);
        setItems(ranked);
        try {
          window.localStorage.setItem(cacheKey, JSON.stringify({ seeds: seedKeys, items: ranked, at: Date.now() }));
        } catch {
          /* quota or blocked storage — the rail still shows for this visit */
        }
      })
      .catch(() => alive && setItems([]));

    return () => {
      alive = false;
    };
  }, [ready, identityReady, who, seedKeys]);

  if (!identityReady || !ready || likes.length === 0 || items.length === 0) return null;

  const name = !identity || identity.guest ? "you" : identity.who;

  return (
    <section>
      <RailHeading
        title={name === "you" ? "Recommended for you" : `Recommended for ${name}`}
        blurb={
          name === "you"
            ? "Matched to the titles you liked."
            : `Matched to what ${name} liked — hearts build this rail.`
        }
        href="/profile#likes"
        linkLabel="Your likes"
      />
      <Scroller className="home-scroller mt-2 gap-2 sm:mt-3 sm:gap-3">
        {items.map((item) => (
          <RailCard key={`recommended-${item.type}-${item.id}`} item={item} />
        ))}
      </Scroller>
    </section>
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
