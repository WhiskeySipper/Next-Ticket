"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { TitleDetail, TitleLite } from "@/lib/types";
import { IconChevronLeft, IconExternal, IconPlay, IconShare } from "./icons";
import { MovieverseCTA } from "./movieverse";
import { TitleCard } from "./title-card";
import { Scroller } from "./row";
import { SectionHeading, Skeleton } from "./ui";
import { useStore, useToast } from "./store";

const LANG_NAMES: Record<string, string> = {
  en: "English", hi: "Hindi", ml: "Malayalam", ta: "Tamil", te: "Telugu", ko: "Korean",
  ja: "Japanese", es: "Spanish", fr: "French", de: "German", pt: "Portuguese", it: "Italian",
  zh: "Chinese", ru: "Russian", sv: "Swedish", da: "Danish", no: "Norwegian", th: "Thai",
  tr: "Turkish", pl: "Polish", fa: "Persian", ar: "Arabic",
};

function formatRuntime(mins: number | null) {
  if (!mins) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

const TABS = [
  { id: "about", label: "About" },
  { id: "cast", label: "Cast & Crew" },
  { id: "watch", label: "Where to Watch" },
  { id: "similar", label: "Similar Movies" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function TitleDetailView({ detail }: { detail: TitleDetail }) {
  const { recordView } = useStore();
  const toast = useToast();
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("about");
  const [bgMuted, setBgMuted] = useState(true);
  const [bgPaused, setBgPaused] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const bgIframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    recordView(detail);
  }, [detail.id, detail.type]);

  // Track when the background YouTube player is ready so unmute commands
  // aren't dropped. Also reset readiness when the trailer changes.
  useEffect(() => {
    setPlayerReady(false);
    setBgPaused(false);
    const onMessage = (e: MessageEvent) => {
      const origin = e.origin || "";
      if (!origin.includes("youtube.com") && !origin.includes("youtube-nocookie.com")) return;
      let data: any = e.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (data && (data.event === "onReady" || data.event === "onStateChange")) {
        setPlayerReady(true);
      }
    };
    window.addEventListener("message", onMessage);
    // Handshake so the embedded player accepts postMessage commands.
    const hs = window.setTimeout(() => {
      bgIframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "listening", id: 1 }),
        "*"
      );
    }, 600);
    // Optimistic fallback: enable the controls even if no ready event arrives.
    const t = window.setTimeout(() => setPlayerReady(true), 1500);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(hs);
      window.clearTimeout(t);
    };
  }, [detail.trailer?.key]);

  // The rail uses the same engine as Movies Like, so it never falls back to
  // TMDB's raw "recommendations" list (which pairs Interstellar with Avengers).
  const [similar, setSimilar] = useState<TitleLite[]>([]);
  const [similarReady, setSimilarReady] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(`/api/similar?type=${detail.type}&id=${detail.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { items?: TitleLite[] } | null) => {
        if (alive && json?.items?.length) setSimilar(json.items.slice(0, 12));
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setSimilarReady(true);
      });
    return () => {
      alive = false;
    };
  }, [detail.type, detail.id]);

  const runtime = formatRuntime(detail.runtime);
  const language = detail.originalLanguage
    ? LANG_NAMES[detail.originalLanguage] ?? detail.originalLanguage.toUpperCase()
    : null;

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: detail.title, text: `NEXT TICKET · ${detail.title}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.push("Link copied", detail.title, "success");
      }
    } catch {
      /* dismissed */
    }
  };

  const castLine = detail.cast.slice(0, 3).map((c) => c.name).join(", ");

  return (
    <div className="pb-12">
      <section className="relative isolate">
        <div className="absolute inset-0 -z-10 h-[380px] overflow-hidden sm:h-[440px]">
          {detail.trailer && detail.trailer.site === "YouTube" ? (
            <>
              <iframe
                ref={bgIframeRef}
                src={`https://www.youtube-nocookie.com/embed/${detail.trailer.key}?autoplay=1&mute=1&controls=0&loop=1&playlist=${detail.trailer.key}&modestbranding=1&playsinline=1&rel=0&enablejsapi=1`}
                title={`${detail.title} trailer background`}
                allow="autoplay; encrypted-media; picture-in-picture"
                className="pointer-events-none h-full w-full scale-110 object-cover"
              />
              <button
                type="button"
                disabled={!playerReady}
                onClick={() => {
                  const nextPaused = !bgPaused;
                  setBgPaused(nextPaused);
                  const iframe = bgIframeRef.current;
                  if (playerReady && iframe?.contentWindow) {
                    iframe.contentWindow.postMessage(
                      JSON.stringify({ event: "command", func: nextPaused ? "pauseVideo" : "playVideo", args: [] }),
                      "*"
                    );
                  } else if (iframe) {
                    const key = detail.trailer!.key;
                    iframe.src = `https://www.youtube-nocookie.com/embed/${key}?autoplay=${nextPaused ? 0 : 1}&mute=${bgMuted ? 1 : 0}&controls=0&loop=1&playlist=${key}&modestbranding=1&playsinline=1&rel=0&enablejsapi=1`;
                  }
                }}
                className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur transition hover:border-accent/45 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
                aria-label={bgPaused ? "Play background trailer" : "Pause background trailer"}
              >
                {bgPaused ? (
                  <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                    Play
                  </>
                ) : (
                  <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" /><rect x="14" y="5" width="4" height="14" /></svg>
                    Pause
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={!playerReady}
                onClick={() => {
                  const next = !bgMuted;
                  setBgMuted(next);
                  const iframe = bgIframeRef.current;
                  if (playerReady && iframe?.contentWindow) {
                    iframe.contentWindow.postMessage(
                      JSON.stringify({ event: "command", func: next ? "mute" : "unMute", args: [] }),
                      "*"
                    );
                  } else if (iframe) {
                    // Fallback: reload with the new mute state if the player
                    // never reported ready. Restarts the clip, but only here.
                    const key = detail.trailer!.key;
                    iframe.src = `https://www.youtube-nocookie.com/embed/${key}?autoplay=${bgPaused ? 0 : 1}&mute=${next ? 1 : 0}&controls=0&loop=1&playlist=${key}&modestbranding=1&playsinline=1&rel=0&enablejsapi=1`;
                  }
                }}
                className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur transition hover:border-accent/45 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
                aria-label={bgMuted ? "Unmute background trailer" : "Mute background trailer"}
              >
                {bgMuted ? (
                  <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z" /><line x1="23" y1="9" x2="17" y2="15" /><line x1="17" y1="9" x2="23" y2="15" /></svg>
                    Unmute
                  </>
                ) : (
                  <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                    Mute
                  </>
                )}
              </button>
            </>
          ) : detail.backdrop ? (
            <img src={detail.backdrop} alt="" className="h-full w-full object-cover object-top opacity-45" />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(70%_60%_at_65%_20%,rgba(217,165,102,0.16),rgba(9,9,9,0))]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0b09] via-[#0d0b09]/80 to-[#0d0b09]/35" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d0b09]/85 via-transparent to-[#0d0b09]/45" />
        </div>

        <div className="mx-auto max-w-[1400px] px-4 pt-5 sm:px-6">
          <Link
            href="/movies"
            className="inline-flex items-center gap-1.5 text-[11px] text-white/40 transition hover:text-accent"
          >
            <IconChevronLeft width={13} height={13} /> Back to the lobby
          </Link>

          <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_318px]">
            {/* animated title */}
            <div className="min-w-0">
              <h1 className="anim-fade-up font-[family-name:var(--font-display)] text-[clamp(40px,6vw,72px)] font-medium leading-[0.95] tracking-[-0.02em] text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.6)]">
                {detail.title}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-white/55">
                <span>{detail.year ?? "Year unavailable"}</span>
                {runtime && <span className="text-white/20">·</span>}
                {runtime && <span>{runtime}</span>}
                {detail.certification && <span className="text-white/20">·</span>}
                {detail.certification && (
                  <span className="rounded border border-white/20 px-1.5 py-0.5 text-[10px] text-white/70">
                    {detail.certification}
                  </span>
                )}
                {detail.type === "tv" && detail.seasons && (
                  <>
                    <span className="text-white/20">·</span>
                    <span>
                      {detail.seasons} season{detail.seasons > 1 ? "s" : ""}
                    </span>
                  </>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {detail.genres.map((g) => (
                  <Link
                    key={g}
                    href={`/movies?genre=${encodeURIComponent(g)}`}
                    className="rounded-md border border-white/12 bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/70 transition hover:border-accent/45 hover:text-accent"
                  >
                    {g}
                  </Link>
                ))}
              </div>

              <dl className="mt-4 space-y-1.5 text-[12.5px]">
                <div className="flex gap-1.5">
                  <dt className="text-white/40">Director:</dt>
                  <dd className="text-white/80">{detail.director ?? detail.creators.join(", ") ?? "Not available"}</dd>
                </div>
                {castLine && (
                  <div className="flex gap-1.5">
                    <dt className="text-white/40">Cast:</dt>
                    <dd className="line-clamp-1 text-white/80">{castLine}</dd>
                  </div>
                )}
              </dl>

              <p className="mt-3 line-clamp-2 max-w-2xl text-[12.5px] leading-relaxed text-white/55">
                {detail.overview || "No synopsis is available from the metadata provider for this title."}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {detail.trailer && (
                  <button
                    onClick={() => setTrailerOpen((v) => !v)}
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-[12px] font-bold uppercase tracking-[0.06em] text-[#171006] transition hover:bg-accent-2"
                  >
                    <IconPlay width={13} height={13} fill="currentColor" />
                    {trailerOpen ? "Hide trailer" : "Watch trailer"}
                  </button>
                )}
                <button
                  onClick={share}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.03] px-4 py-2.5 text-[12px] font-medium text-white/80 transition hover:border-white/25 hover:text-white"
                >
                  <IconShare width={13} height={13} /> Share
                </button>
              </div>

              {trailerOpen && detail.trailer && (
                <div className="anim-fade-up mt-4 overflow-hidden rounded-xl border border-white/10 bg-black">
                  <div className="aspect-video">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${detail.trailer.key}?autoplay=1&rel=0`}
                      title={`${detail.title} trailer`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* ratings */}
            <RatingsPanel detail={detail} />
          </div>

          {/* movieverse bar */}
          <div className="mt-5">
            <MovieverseCTA
              full
              item={{
                id: detail.id,
                type: detail.type,
                title: detail.title,
                year: detail.year,
                overview: detail.overview,
                poster: detail.poster,
                imdbId: detail.imdbId,
              }}
            />
          </div>

          {/* tabs */}
          <div className="mt-7 border-b border-white/10">
            <div className="no-scrollbar flex gap-6 overflow-x-auto">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  aria-pressed={tab === t.id}
                  className={`relative shrink-0 pb-3 text-[12px] font-medium transition ${
                    tab === t.id ? "text-accent" : "text-white/55 hover:text-white"
                  }`}
                >
                  {t.label}
                  {tab === t.id && <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-accent" />}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5">
            {tab === "about" && (
              <div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Meta label="Release Date" value={detail.releaseDate ? new Date(detail.releaseDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : detail.year ?? "Not available"} />
                  <Meta label="Language" value={language ?? "Not available"} />
                  <Meta label="Runtime" value={runtime ?? (detail.type === "tv" ? "Per episode varies" : "Not available")} />
                  <Meta label="Age Rating" value={detail.certification ?? "Not rated"} />
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                  <div>
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">Movie Details</h2>
                    <p className="mt-3 text-[13.5px] leading-[1.8] text-white/70">
                      {detail.overview || "No synopsis is available from the metadata provider for this title."}
                    </p>
                    {detail.tagline && (
                      <p className="mt-3 font-[family-name:var(--font-display)] text-[15px] italic text-accent/70">
                        “{detail.tagline}”
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-white/8 bg-[#121110] p-4">
                    <dl className="space-y-2.5 text-[12px]">
                      <Row k="Status" v={detail.status ?? "Not available"} />
                      <Row k="Original language" v={language ?? "Not available"} />
                      <Row k="TMDB ID" v={String(detail.id)} />
                      <Row k="IMDb ID" v={detail.imdbId ?? "Not available"} />
                      {detail.type === "tv" && <Row k="Episodes" v={detail.episodes ? String(detail.episodes) : "—"} />}
                    </dl>
                    {detail.imdbId && (
                      <a
                        href={`https://www.imdb.com/title/${detail.imdbId}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-white/45 transition hover:text-accent"
                      >
                        <IconExternal width={11} height={11} /> Open on IMDb
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === "cast" && (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                <div>
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">Main Cast</h2>
                  {detail.cast.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {detail.cast.map((c) => (
                        <span
                          key={c.name}
                          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] py-1 pl-1 pr-3 text-[12px] text-white/75"
                        >
                          {c.profile ? (
                            <img src={c.profile} alt="" className="h-6 w-6 rounded-full object-cover" />
                          ) : (
                            <span className="grid h-6 w-6 place-items-center rounded-full bg-white/10 text-[9px] font-semibold text-white/60">
                              {c.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                          {c.name}
                          {c.character && <span className="text-white/30">· {c.character}</span>}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-[12.5px] text-white/40">No cast data is available from the metadata provider.</p>
                  )}
                </div>
                <div className="rounded-xl border border-white/8 bg-[#121110] p-4">
                  <dl className="space-y-2.5 text-[12px]">
                    <Row k={detail.type === "tv" ? "Created by" : "Director"} v={detail.director ?? detail.creators.join(", ") ?? "Not available"} />
                    <Row k="Cast" v={detail.cast.length ? `${detail.cast.length} credited` : "—"} />
                  </dl>
                </div>
              </div>
            )}

            {tab === "watch" && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">Where to Watch</h2>
                  {detail.providerRegion && (
                    <span className="text-[10px] uppercase tracking-wider text-white/30">{detail.providerRegion}</span>
                  )}
                </div>
                {detail.providers.length > 0 ? (
                  <>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {detail.providers.map((p) => (
                        <a
                          key={`${p.name}-${p.kind}`}
                          href={p.link ?? undefined}
                          target={p.link ? "_blank" : undefined}
                          rel="noopener noreferrer"
                          className="group flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 transition hover:border-accent/40"
                        >
                          {p.logo ? (
                            <img src={p.logo} alt="" className="h-5 w-5 rounded object-contain" />
                          ) : (
                            <span className="grid h-5 w-5 place-items-center rounded bg-white/10 text-[9px]">
                              {p.name.slice(0, 1)}
                            </span>
                          )}
                          <span className="text-[12px] text-white/75 group-hover:text-white">{p.name}</span>
                          <span className="text-[9px] uppercase tracking-wider text-white/30">{p.kind}</span>
                        </a>
                      ))}
                    </div>
                    <p className="mt-3 text-[11px] text-white/30">
                      Availability from TMDB / JustWatch for {detail.providerRegion}. Region-aware and never guessed — check
                      the provider for the latest price and catalogue.
                    </p>
                  </>
                ) : (
                  <p className="mt-3 max-w-xl text-[12.5px] leading-relaxed text-white/40">
                    No streaming availability found for this title in the checked region. We never guess a platform — if it
                    isn&apos;t in the licensed availability feed, it stays blank.
                  </p>
                )}
              </div>
            )}

            {tab === "similar" && (
              <div>
                {similar.length > 0 ? (
                  <Scroller>
                    {similar.map((item: TitleLite) => (
                      <div key={`${item.type}-${item.id}`} className="snap-start">
                        <TitleCard item={item} />
                      </div>
                    ))}
                  </Scroller>
                ) : (
                  <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-white/40">
                    No related titles are available from the metadata provider yet.
                  </p>
                )}
              </div>
            )}
          </div>

          <p className="mt-10 flex flex-wrap items-center gap-2 text-[11px] text-white/25">
            <IconExternal width={12} height={12} />
            Metadata via TMDB. Ratings via licensed provider only. Streaming availability is region-aware.
          </p>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-[1400px] px-4 sm:px-6">
        <SectionHeading emoji="🎟" title="More like this" href="/movies-like" linkLabel="Movies Like" />
        {similar.length > 0 ? (
          <Scroller>
            {similar.map((item: TitleLite) => (
              <div key={`related-${item.type}-${item.id}`} className="snap-start">
                <TitleCard item={item} />
              </div>
            ))}
          </Scroller>
        ) : similarReady ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-white/40">
            No related titles are available from the metadata provider yet.
          </p>
        ) : (
          <div className="flex gap-3 overflow-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="w-[146px] shrink-0">
                <Skeleton className="aspect-[2/3] w-full rounded-[14px]" />
                <Skeleton className="mt-2 h-3 w-3/4" />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/8 bg-[#121110] px-4 py-3">
      <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">{label}</p>
      <p className="mt-1 text-[13px] text-white/85">{value}</p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-white/40">{k}</dt>
      <dd className="text-right text-white/80">{v}</dd>
    </div>
  );
}

function RatingsPanel({ detail }: { detail: TitleDetail }) {
  const r = detail.ratings;
  const rows = [
    { id: "imdb", label: "IMDb", value: r.imdb.score, suffix: "/10", note: r.imdb.votes ? `${r.imdb.votes} votes` : null, color: "#f5c518" },
    { id: "rt", label: "Rotten Tomatoes", value: r.rtCritics.score, suffix: "%", note: "Critics", color: "#fa320a" },
    { id: "rta", label: "Rotten Tomatoes", value: r.rtAudience.score, suffix: "%", note: "Audience", color: "#ff7b26" },
    { id: "meta", label: "Metacritic", value: r.metacritic.score, suffix: "/100", note: "Metascore", color: "#9ccb3b" },
    { id: "tmdb", label: "TMDB", value: r.tmdb.score, suffix: "/10", note: r.tmdb.votes ? `${r.tmdb.votes.toLocaleString()} votes` : null, color: "#01b4e4" },
  ].filter((row) => row.value !== null || row.id === "imdb" || row.id === "meta" || row.id === "tmdb");

  return (
    <aside className="h-fit rounded-xl border border-white/10 bg-[#111110]/95 p-4 backdrop-blur">
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40">Ratings</p>
      <div className="mt-3 space-y-3">
        {rows.map((row) => {
          const available = row.value !== null && Number.isFinite(row.value);
          return (
            <div key={row.id} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: row.color }} />
                <div>
                  <p className="text-[11.5px] leading-tight text-white/80">{row.label}</p>
                  {row.note && <p className="text-[9.5px] text-white/30">{row.note}</p>}
                </div>
              </div>
              <p className="text-right">
                {available ? (
                  <>
                    <span className="font-[family-name:var(--font-display)] text-[17px] leading-none text-white">
                      {row.value!.toFixed(row.suffix === "/10" ? 1 : 0)}
                    </span>
                    <span className="text-[9.5px] text-white/35">{row.suffix}</span>
                  </>
                ) : (
                  <span className="text-[10px] text-white/30">Not available</span>
                )}
              </p>
            </div>
          );
        })}
      </div>
      <p className="mt-3 border-t border-white/8 pt-2.5 text-[9.5px] leading-relaxed text-white/25">
        {r.source
          ? `Third-party scores via ${r.source}. Sources stay separate — never blended into one number.`
          : "No licensed rating provider configured. Nothing here is estimated."}
      </p>
    </aside>
  );
}
