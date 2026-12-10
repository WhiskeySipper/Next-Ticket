"use client";

import Link from "next/link";
import { useState } from "react";
import type { BuilderAnswers, PickResult, TitleLite } from "@/lib/types";
import {
  AUDIENCES,
  KINDS,
  LANGUAGES,
  MOODS,
  PERIODS,
  PLATFORMS,
  Q_GENRES,
  RATING_PREFS,
  RUNTIMES,
  STORY_STYLES,
} from "@/lib/brand";
import { IconCheck, IconShuffle, IconSparkles, IconStar, IconTicket } from "./icons";
import { PosterScore } from "./poster-score";
import { MovieverseCTA, MovieverseIconButton } from "./movieverse";
import { Poster } from "./poster";

const EMPTY: BuilderAnswers = {
  who: "Just Me",
  kind: "Movie",
  mood: "Exciting",
  genre: "Any genre",
  story: "Underrated",
  period: "Any year",
  runtime: "Any runtime",
  rating: "Above average",
  language: "Any language",
  platform: "Any platform",
  excludeWatched: false,
  excludeWatchlist: false,
  awardWinning: false,
  exclude: [],
};

function ChipRow({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="border-b border-white/[0.06] py-2.5 last:border-0">
      <p className="mb-1.5 text-[11px] text-white/40 sm:text-[10.5px]">{label}</p>
      <div className="flex flex-wrap gap-2 sm:gap-1.5">
        {options.map((o) => {
          const active = value === o;
          return (
            <button
              key={o}
              type="button"
              onClick={() => onChange(o)}
              aria-pressed={active}
              className={`inline-flex min-h-[38px] items-center rounded-full border px-3 py-2 text-[12.5px] transition sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[11px] ${
                active
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-white/10 bg-white/[0.02] text-white/60 hover:border-white/25 hover:text-white"
              }`}
            >
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Check({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="flex min-h-[36px] w-full items-center gap-2 rounded-md py-2 text-left text-[13px] text-white/60 transition hover:text-white sm:min-h-0 sm:py-1 sm:text-[11.5px]"
    >
      <span
        className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded border sm:h-3.5 sm:w-3.5 ${
          on ? "border-accent bg-accent text-[#171006]" : "border-white/20"
        }`}
      >
        {on && <IconCheck width={9} height={9} strokeWidth={3} />}
      </span>
      {label}
    </button>
  );
}

export function PickView() {
  const [answers, setAnswers] = useState<BuilderAnswers>(EMPTY);
  const [result, setResult] = useState<PickResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<TitleLite | null>(null);

  const set = <K extends keyof BuilderAnswers>(key: K, value: BuilderAnswers[K]) =>
    setAnswers((a) => ({ ...a, [key]: value }));

  const submit = async (shuffle = false) => {
    setLoading(true);
    setError(null);
    const exclude = shuffle && picked ? [picked.id] : [];
    try {
      const res = await fetch("/api/pick", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...answers, exclude, seed: shuffle ? Date.now() : 0 }),
      });
      if (!res.ok) throw new Error("pick");
      const json: PickResult = await res.json();
      setResult(json);
      setPicked(json.items[0] ?? null);
    } catch {
      setError("The booth couldn't reach the catalogue. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const genreOptions = ["Any genre", ...Q_GENRES] as const;

  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-14 pt-10 sm:px-6">
      <header className="max-w-2xl">
        <p className="mb-3 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-accent/80">
          <IconShuffle width={13} height={13} /> Pick For Me
        </p>
        <h1 className="text-[clamp(28px,4.2vw,44px)] font-semibold leading-[1.08] tracking-[-0.02em] text-white">
          Pick a movie for me.
        </h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/45">
          Tell us what you&apos;re in the mood for, and we&apos;ll find the perfect movie for you.
        </p>
      </header>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_352px]">
        {/* form */}
        <div className="rounded-2xl border border-white/8 bg-[#121110] p-4 sm:p-5">
          <ChipRow label="Who's watching?" options={AUDIENCES} value={answers.who} onChange={(v) => set("who", v)} />
          <ChipRow label="What do you want to watch?" options={KINDS} value={answers.kind} onChange={(v) => set("kind", v)} />
          <ChipRow label="Mood" options={MOODS} value={answers.mood} onChange={(v) => set("mood", v)} />
          <ChipRow label="Genre" options={genreOptions} value={answers.genre} onChange={(v) => set("genre", v)} />
          <ChipRow label="Story preference" options={STORY_STYLES} value={answers.story} onChange={(v) => set("story", v)} />
          <ChipRow label="Release period" options={PERIODS} value={answers.period} onChange={(v) => set("period", v)} />
          <ChipRow label="Runtime" options={RUNTIMES} value={answers.runtime} onChange={(v) => set("runtime", v)} />
          <ChipRow label="Rating preference" options={RATING_PREFS} value={answers.rating} onChange={(v) => set("rating", v)} />
          <ChipRow label="Language" options={LANGUAGES} value={answers.language} onChange={(v) => set("language", v)} />
          <ChipRow label="Streaming on" options={PLATFORMS} value={answers.platform} onChange={(v) => set("platform", v)} />

          <div className="mt-3 space-y-1 border-t border-white/[0.06] pt-3">
            <Check on={answers.awardWinning} label="Award-winning only" onClick={() => set("awardWinning", !answers.awardWinning)} />
          </div>

          <button
            onClick={() => submit(false)}
            disabled={loading}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 text-[12px] font-bold uppercase tracking-[0.1em] text-[#171006] shadow-[0_16px_44px_-20px_rgba(217,165,102,0.9)] transition hover:bg-accent-2 disabled:opacity-60"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#171006]/30 border-t-[#171006]" />
            ) : (
              <IconTicket width={15} height={15} />
            )}
            Pick my movie
          </button>
        </div>

        {/* pick panel */}
        <aside className="lg:sticky lg:top-20">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(120%_100%_at_50%_0%,#231d15_0%,#131211_60%,#0f0e0d_100%)] p-4">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent/85">
              <IconSparkles width={11} height={11} /> Your Pick
            </p>

            {picked ? (
              <>
                <div className="mt-3 flex gap-3">
                  <Link
                    href={`/title/${picked.type}/${picked.id}`}
                    className="h-[132px] w-[88px] shrink-0 overflow-hidden rounded-lg border border-white/12 shadow-[0_18px_40px_-20px_rgba(0,0,0,1)]"
                  >
                    <Poster item={picked} sizes="88px" />
                  </Link>
                  <div className="min-w-0">
                    <Link href={`/title/${picked.type}/${picked.id}`} className="block text-[15px] font-semibold leading-tight text-white hover:text-accent">
                      {picked.title}
                    </Link>
                    <p className="mt-0.5 text-[10.5px] text-white/40">
                      {picked.year ?? "—"} · {picked.type === "tv" ? "TV" : "Film"}
                    </p>
                    {picked.vote !== null && (
                      <p className="mt-1 inline-flex items-center gap-1 rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-white/75">
                        <IconStar width={9} height={9} className="text-accent" fill="currentColor" />
                        {picked.vote.toFixed(1)} TMDB
                      </p>
                    )}
                    <p className="mt-1.5 line-clamp-4 text-[11px] leading-relaxed text-white/45">
                      {picked.overview || "No synopsis available."}
                    </p>
                  </div>
                </div>

                {result && result.reasons.length > 0 && (
                  <div className="mt-3 rounded-lg border border-white/8 bg-black/25 p-2.5">
                    <p className="text-[9.5px] uppercase tracking-[0.14em] text-white/30">Why this matches</p>
                    <ul className="mt-1 space-y-0.5">
                      {result.reasons.slice(0, 4).map((r) => (
                        <li key={r} className="flex items-start gap-1 text-[10.5px] leading-snug text-accent/80">
                          <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-accent/70" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result && result.relaxed.length > 0 && (
                  <p className="mt-2 rounded-lg border border-accent/20 bg-accent/[0.05] px-2 py-1.5 text-[10px] text-accent/80">
                    Relaxed: {result.relaxed.join(", ")}
                  </p>
                )}

                <div className="mt-3 grid gap-1.5">
                  <Link
                    href={`/title/${picked.type}/${picked.id}`}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-white/12 px-3 py-2 text-[11px] font-medium text-white/80 transition hover:border-accent/40 hover:text-accent"
                  >
                    View full ticket
                  </Link>
                  <button
                    onClick={() => submit(true)}
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/12 px-2 py-2 text-[10.5px] text-white/70 transition hover:border-accent/40 hover:text-accent disabled:opacity-50"
                  >
                    <IconShuffle width={11} height={11} /> Try another pick
                  </button>
                  <MovieverseCTA
                    item={{
                      id: picked.id,
                      type: picked.type,
                      title: picked.title,
                      year: picked.year,
                      overview: picked.overview,
                      poster: picked.poster,
                    }}
                  />
                </div>
              </>
            ) : (
              <div className="mt-3 rounded-lg border border-dashed border-white/12 px-3 py-8 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-accent/30 bg-accent/10 text-accent">
                  <IconTicket width={22} height={22} />
                </span>
                <p className="mt-3 text-[12.5px] font-medium text-white/80">No ticket printed yet</p>
                <p className="mt-1 text-[11px] leading-relaxed text-white/35">
                  Answer the questions and we&apos;ll put one film right here.
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {error && <div className="mt-5 rounded-xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200/90">{error}</div>}

      {result && result.items.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-white/12 p-8 text-center">
          <h2 className="text-[17px] font-semibold text-white">No tickets printed</h2>
          <p className="mx-auto mt-1.5 max-w-md text-[12.5px] text-white/45">
            That combination is too specific for the catalogue. Loosen the runtime or language — or switch “Highly rated” down
            to “Above average”.
          </p>
        </div>
      )}

      {result && result.items.length > 1 && (
        <section className="mt-9">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Also in the running</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {result.items.slice(1, 6).map((item) => (
              <div key={`${item.type}-${item.id}`} className="group">
                <Link
                  href={`/title/${item.type}/${item.id}`}
                  className="poster-tile block overflow-hidden rounded-xl border border-white/[0.07]"
                >
                  <div className="relative aspect-[2/3]">
                    <div className="poster-art absolute inset-0">
                      <Poster item={item} />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-2">
                      <p className="line-clamp-2 text-[11.5px] font-semibold leading-tight text-white">{item.title}</p>
                      <p className="mt-0.5 text-[9.5px] text-white/45">
                        {item.year ?? "—"}{" "}
                        <PosterScore type={item.type} id={item.id} vote={item.vote} releaseDate={item.releaseDate} variant="inline" />
                      </p>
                    </div>
                    <div className="absolute right-1.5 top-1.5">
                      <MovieverseIconButton item={item} />
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
