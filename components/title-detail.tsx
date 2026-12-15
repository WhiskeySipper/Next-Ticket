"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { TitleDetail, TitleLite } from "@/lib/types";
import { IconChevronLeft, IconExternal, IconHeart, IconPlay, IconTicketStar } from "./icons";
import { MovieverseModal, movieverseAddUrl } from "./movieverse";
import { StudioLogo, StudioWhitenFilter } from "./studio-logo";
import { TitleCard } from "./title-card";
import { Scroller } from "./row";
import { SectionHeading, Skeleton } from "./ui";
import { useStore, useToast } from "./store";
import { useIdentity } from "./identity";
import { useLastPlace } from "./last-place";
import { useYouTubeAutoplay } from "./yt-background";

/**
 * Where each ticket-holder streams from, for the redirect button by Play.
 * Cinejoy takes a search term as `?q=`; 7Movies only opens its search box with
 * `?search=1` and reads no term from the address.
 */
const WATCH_SITES: Record<string, { name: string; url: string; takesQuery: boolean }> = {
  Whiskeyy: { name: "Cinejoy", url: "https://cinejoy.pk/search", takesQuery: true },
  Matildaa: { name: "7Movies", url: "https://7movies.mn/?search=1", takesQuery: false },
};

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
  const { recordView, hasVerse, hasLike, toggleLike } = useStore();
  const { identity } = useIdentity();
  const toast = useToast();
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("about");
  const [bgMuted, setBgMuted] = useState(true);
  const [bgPaused, setBgPaused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [verseOpen, setVerseOpen] = useState(false);
  const bgIframeRef = useRef<HTMLIFrameElement | null>(null);
  useYouTubeAutoplay(bgIframeRef, detail.trailer?.key);

  useEffect(() => {
    recordView(detail);
  }, [detail.id, detail.type]);

  // YouTube's postMessage API ignores a command until the player has been told
  // to listen, and every command must carry the same id as the handshake. Both
  // are sent on each interaction (plus two retries) so a slow player boot or a
  // late handshake can't swallow the click.
  const playerCommand = (func: string) => {
    const win = bgIframeRef.current?.contentWindow;
    if (!win) return;
    const send = () => {
      win.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
      win.postMessage(JSON.stringify({ event: "command", func, args: [], id: 1 }), "*");
    };
    send();
    window.setTimeout(send, 350);
    window.setTimeout(send, 900);
  };

  // Reset the control state when the trailer changes and keep nudging the
  // player to listen for the first few seconds of its life.
  useEffect(() => {
    setBgPaused(false);
    let ticks = 0;
    const hs = window.setInterval(() => {
      ticks += 1;
      bgIframeRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
      if (ticks >= 12) window.clearInterval(hs);
    }, 400);
    return () => window.clearInterval(hs);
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

  // Back returns to the page this ticket was opened from, not always Browse.
  const back = useLastPlace("/movies");

  const runtime = formatRuntime(detail.runtime);
  const language = detail.originalLanguage
    ? LANG_NAMES[detail.originalLanguage] ?? detail.originalLanguage.toUpperCase()
    : null;
  const released = detail.releaseDate
    ? new Date(detail.releaseDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : detail.year ?? "Not available";
  const productionCompanies = detail.productionCompanies ?? [];
  const inVerse = hasVerse(detail);
  const liked = hasLike(detail);
  const who = identity?.who ?? "Guest";
  // Guests have no streaming site of their own, so the button stays hidden.
  const watchSite = identity && !identity.guest ? WATCH_SITES[identity.who] : undefined;
  const watchUrl = watchSite
    ? watchSite.takesQuery
      ? `${watchSite.url}?q=${encodeURIComponent(detail.title)}`
      : watchSite.url
    : "";

  // The heart studies taste: every like is stored for the profile that tapped it,
  // and the lobby builds that profile's Recommended rail from those likes.
  const like = () => {
    const nowLiked = toggleLike(detail);
    toast.push(
      nowLiked ? "Liked" : "Like removed",
      nowLiked
        ? `${detail.title} · saved to ${who === "Guest" ? "your" : `${who}'s`} taste`
        : `${detail.title} · no longer in ${who === "Guest" ? "your" : `${who}'s`} taste`,
      nowLiked ? "success" : "default",
    );
  };

  const castLine = detail.cast.slice(0, 3).map((c) => c.name).join(", ");

  return (
    <div className="pb-12">
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          {detail.trailer && detail.trailer.site === "YouTube" ? (
            <iframe
              ref={bgIframeRef}
              src={`https://www.youtube-nocookie.com/embed/${detail.trailer.key}?autoplay=1&mute=1&controls=0&loop=1&playlist=${detail.trailer.key}&modestbranding=1&playsinline=1&rel=0&enablejsapi=1`}
              title={`${detail.title} trailer background`}
              allow="autoplay; encrypted-media; picture-in-picture"
              className="pointer-events-none absolute left-1/2 top-1/2 aspect-video w-[max(100%,177.78vh)] -translate-x-1/2 -translate-y-1/2 scale-[1.22] border-0"
            />
          ) : detail.backdrop ? (
            <img src={detail.backdrop} alt="" className="h-full w-full object-cover object-top opacity-45" />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(70%_60%_at_65%_20%,rgba(217,165,102,0.16),rgba(9,9,9,0))]" />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(13,11,9,0.6)_0%,rgba(13,11,9,0.14)_26%,rgba(13,11,9,0.42)_64%,#0d0b09_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#0d0b09_0%,rgba(13,11,9,0.74)_36%,rgba(13,11,9,0.2)_70%,rgba(13,11,9,0.04)_100%)]" />
        </div>

        {/* Trailer controls live above the hero content (the background layer sits
            behind it at -z-10, so buttons placed in there could never be clicked). */}
        {detail.trailer && detail.trailer.site === "YouTube" && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
            <div className="mx-auto flex max-w-[1400px] justify-end px-4 pt-[calc(env(safe-area-inset-top)+1rem)] sm:px-6">
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextPaused = !bgPaused;
                    setBgPaused(nextPaused);
                    playerCommand(nextPaused ? "pauseVideo" : "playVideo");
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/55 text-white/90 backdrop-blur transition hover:border-accent/45 hover:text-accent"
                  aria-label={bgPaused ? "Play background trailer" : "Pause background trailer"}
                >
                  {bgPaused ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" /><rect x="14" y="5" width="4" height="14" /></svg>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = !bgMuted;
                    setBgMuted(next);
                    playerCommand(next ? "mute" : "unMute");
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/55 text-white/90 backdrop-blur transition hover:border-accent/45 hover:text-accent"
                  aria-label={bgMuted ? "Unmute background trailer" : "Mute background trailer"}
                >
                  {bgMuted ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z" /><line x1="23" y1="9" x2="17" y2="15" /><line x1="17" y1="9" x2="23" y2="15" /></svg>
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-[1400px] px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)] sm:px-6">
          <Link
            href={back.href}
            className="inline-flex items-center gap-1.5 text-[11px] text-white/40 transition hover:text-accent"
          >
            <IconChevronLeft width={13} height={13} /> {back.label}
          </Link>

          <div className="mt-6 grid min-h-[520px] content-end gap-6 pb-8 lg:min-h-[620px] lg:grid-cols-[minmax(0,1fr)_290px] lg:items-end lg:gap-10">
            {/* info */}
            <div className="min-w-0">
              <h1 className="sr-only">{detail.title}</h1>
              {detail.logo ? (
                <img
                  src={detail.logo}
                  alt={detail.title}
                  className="anim-fade-up mb-4 max-h-[128px] w-auto max-w-[280px] object-contain object-left drop-shadow-[0_10px_30px_rgba(0,0,0,0.8)] sm:max-w-[380px]"
                />
              ) : (
                <h1 className="anim-fade-up font-[family-name:var(--font-display)] text-[clamp(34px,4.6vw,60px)] font-medium leading-[0.98] tracking-[-0.02em] text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.6)]">
                  {detail.title}
                </h1>
              )}

              {/* genres */}
              <div className="flex flex-wrap gap-2">
                {detail.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-[11px] text-white/80"
                  >
                    {g}
                  </span>
                ))}
              </div>

              {/* action row */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setTrailerOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-[12px] font-bold text-black transition hover:bg-white/90"
                >
                  <IconPlay width={13} height={13} fill="currentColor" />
                  Play
                </button>
                {watchSite && (
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Search on ${watchSite.name}`}
                    title={`Search on ${watchSite.name}`}
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/85 transition hover:border-accent/45 hover:text-accent"
                  >
                    <IconExternal width={14} height={14} />
                  </a>
                )}
                <button
                  onClick={() => {
                    if (detail.type === "movie") {
                      window.open(movieverseAddUrl(detail), "_blank", "noopener,noreferrer");
                      return;
                    }
                    setVerseOpen(true);
                  }}
                  aria-label={`Add ${detail.title} to Our Movieverse`}
                  title="Add it to Our Movieverse"
                  className={`grid h-9 w-9 place-items-center rounded-full border transition ${
                    inVerse
                      ? "border-emerald-400/60 bg-emerald-400/20 text-emerald-200"
                      : "border-white/15 bg-white/[0.06] text-white/85 hover:border-accent/45 hover:text-accent"
                  }`}
                >
                  <IconTicketStar width={15} height={15} />
                </button>
                <button
                  onClick={like}
                  aria-pressed={liked}
                  aria-label={liked ? `Remove ${detail.title} from likes` : `Like ${detail.title}`}
                  title={liked ? "Remove from your likes" : "Like this"}
                  className={`grid h-9 w-9 place-items-center rounded-full border transition ${
                    liked
                      ? "border-rose-400/60 bg-rose-500/20 text-rose-300"
                      : "border-white/15 bg-white/[0.06] text-white/85 hover:border-accent/45 hover:text-accent"
                  }`}
                >
                  <IconHeart width={15} height={15} fill={liked ? "currentColor" : "none"} />
                </button>
              </div>

              {/* metadata line */}
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/70">
                <span className="inline-flex items-center gap-1">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="text-accent"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                  <span className="font-medium text-white">
                    {detail.ratings.imdb.score !== null
                      ? detail.ratings.imdb.score.toFixed(1)
                      : detail.vote !== null
                      ? detail.vote.toFixed(1)
                      : "—"}
                  </span>
                  <span className="text-white/40">/10</span>
                </span>
                {detail.year && <span className="text-white/30">·</span>}
                {detail.year && <span>{detail.year}</span>}
                {runtime && <span className="text-white/30">·</span>}
                {runtime && <span>{runtime}</span>}
                {detail.certification && <span className="text-white/30">·</span>}
                {detail.certification && (
                  <span className="rounded border border-white/25 px-1.5 py-0.5 text-[10px] text-white/75">
                    {detail.certification}
                  </span>
                )}
              </div>

              <p className="mt-1 text-[11px] text-white/45">Director: {detail.director ?? detail.creators.join(", ") ?? "Not available"}</p>

              <p className={`mt-3 max-w-2xl text-[13px] leading-relaxed text-white/70 ${expanded ? "" : "line-clamp-3"}`}>
                {detail.overview || "No synopsis is available from the metadata provider for this title."}
              </p>
              {detail.overview.length > 180 && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-1.5 text-[11.5px] font-semibold text-accent/85 underline-offset-2 transition hover:text-accent hover:underline"
                >
                  {expanded ? "Read less" : "Read more"}
                </button>
              )}
              {detail.tagline && (
                <p className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-[14px] italic text-accent/70">
                  “{detail.tagline}”
                </p>
              )}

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

            {/* metadata cards + studios */}
            <div className="flex flex-col gap-2.5">
              <StudioWhitenFilter />
              <div className="grid grid-cols-2 gap-2.5">
                <MetaCard icon="clock" label="Runtime" value={runtime ?? "—"} />
                <MetaCard icon="globe" label="Language" value={language ?? "—"} />
                <MetaCard icon="calendar" label="Released" value={released} />
              </div>

              {productionCompanies.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {productionCompanies.map((company) =>
                    company.logo ? (
                      <StudioLogo
                        key={company.name}
                        src={company.logo}
                        name={company.name}
                        className="h-8 w-auto max-w-full object-contain object-left opacity-95"
                      />
                    ) : (
                      <span
                        key={company.name}
                        className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80"
                      >
                        {company.name}
                      </span>
                    ),
                  )}
                </div>
              )}
            </div>
          </div>

        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <MovieverseModal item={detail} open={verseOpen} onClose={() => setVerseOpen(false)} />

          {/* tabs */}
          <div className="mt-6">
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
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="h-fit rounded-xl border border-white/8 bg-[#121110] p-5">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">Movie Details</h2>
                  <dl className="mt-3 space-y-2.5 text-[12px]">
                    <Row k="Status" v={detail.status ?? "Not available"} />
                    <Row k="Release date" v={released} />
                    <Row k="Original language" v={language ?? "Not available"} />
                    <Row k="Runtime" v={runtime ?? (detail.type === "tv" ? "Per episode varies" : "Not available")} />
                    <Row k="Age rating" v={detail.certification ?? "Not rated"} />
                    <Row k={detail.type === "tv" ? "Created by" : "Director"} v={detail.director || detail.creators.join(", ") || "Not available"} />
                    {detail.type === "tv" && <Row k="Episodes" v={detail.episodes ? String(detail.episodes) : "—"} />}
                  </dl>
                </div>

                <RatingsPanel detail={detail} />
              </div>
            )}

            {tab === "cast" && (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">Main Cast</h2>
                  {(detail.director || detail.creators.length > 0) && (
                    <span className="text-[11px] text-white/35">
                      {detail.director
                        ? `Directed by ${detail.director}`
                        : `Created by ${detail.creators.join(", ")}`}
                    </span>
                  )}
                </div>
                {detail.cast.length > 0 ? (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {detail.cast.map((c) => (
                      <div
                        key={c.name}
                        className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-2 transition hover:border-accent/30"
                      >
                        <div className="aspect-[4/5] w-full overflow-hidden rounded-lg border border-white/10 bg-card">
                          {c.profile ? (
                            <img src={c.profile} alt={c.name} loading="lazy" className="h-full w-full object-cover" />
                          ) : (
                            <div className="grid h-full place-items-center text-[11px] font-semibold tracking-wider text-white/30">
                              {c.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <p className="mt-2 truncate text-[11.5px] font-medium text-white/90">{c.name}</p>
                        <p className="truncate text-[10px] text-white/40">{c.character ?? "—"}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-[12.5px] text-white/40">No cast data is available from the metadata provider.</p>
                )}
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

const META_ICONS = {
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
  shield: <><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /></>,
};

function MetaCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: keyof typeof META_ICONS;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-3 text-left backdrop-blur-sm">
      <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/80">
        {icon && (
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {META_ICONS[icon]}
          </svg>
        )}
        {label}
      </p>
      <p className="mt-1.5 text-[14px] font-semibold text-white">{value}</p>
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
