"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SimilarItem } from "@/lib/types";
import { IconChevronRight, IconSparkles, IconTicket } from "./icons";
import { MovieverseCTA } from "./movieverse";
import { PosterScore } from "./poster-score";
import { Poster } from "./poster";
import { MovieverseIconButton } from "./movieverse";
import { EmptyState, Skeleton } from "./ui";
import { useStore } from "./store";

const EXAMPLES = [
  "Something romantic for date night",
  "A movie with an unforgettable ending",
  "Something beautiful but heartbreaking",
  "A mind-bending thriller",
  "I want something emotional tonight...",
  "Make me laugh for two hours",
];

export function MoodView() {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<SimilarItem[] | null>(null);
  const [reading, setReading] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { missingIds } = useStore();
  const booted = useRef(false);

  // Seed the "Recommended for you" grid so the page isn't empty before a prompt.
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    let alive = true;
    fetch("/api/mood", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ q: "something great to watch tonight", exclude: [] }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (alive && json?.items?.length) setItems(json.items);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const submit = async (text?: string) => {
    const prompt = (text ?? q).trim();
    if (!prompt) return;
    setQ(prompt);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/mood", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ q: prompt, exclude: missingIds }),
      });
      if (!res.ok) throw new Error("mood");
      const json = await res.json();
      setItems(json.items ?? []);
      setReading(json.interpretation ?? []);
    } catch {
      setError("Mood Match is taking a breath. Try once more.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-14 pt-10 sm:px-6">
      <header className="max-w-2xl">
        <p className="mb-3 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-accent/80">
          <IconSparkles width={13} height={13} /> Mood Match
        </p>
        <h1 className="text-[clamp(28px,4.2vw,44px)] font-semibold leading-[1.08] tracking-[-0.02em] text-white">
          How are you feeling today?
        </h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/45">
          Tell us what you&apos;re in the mood for, and we&apos;ll find the perfect movie to match it.
        </p>
      </header>

      <div className="mt-6 rounded-2xl border border-white/8 bg-[#121110] p-3">
        <div className="flex items-end gap-2">
          <textarea
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={2}
            placeholder="e.g. I want something emotional tonight..."
            className="min-h-[54px] w-full resize-none bg-transparent px-2 py-2 text-[13px] leading-relaxed text-white outline-none placeholder:text-white/25"
          />
          <button
            onClick={() => submit()}
            disabled={loading || !q.trim()}
            aria-label="Match my mood"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[#171006] transition hover:bg-accent-2 disabled:opacity-35"
          >
            {loading ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#171006]/30 border-t-[#171006]" />
            ) : (
              <IconChevronRight width={16} height={16} strokeWidth={2.4} />
            )}
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Quick suggestions</p>
          <div className="mt-2.5 space-y-1.5">
            {EXAMPLES.map((e) => (
              <button
                key={e}
                onClick={() => submit(e)}
                className="flex w-full items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2 text-left text-[11.5px] text-white/60 transition hover:border-accent/40 hover:text-white"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" />
                <span className="line-clamp-1">{e}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-white/25">
            A rule-based reading maps your sentence to mood, genre and pacing signals, then queries the catalogue. No model is
            pretending to be connected.
          </p>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Recommended for you</p>
            {reading.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {reading.map((r) => (
                  <span key={r} className="rounded-full border border-accent/25 bg-accent/[0.07] px-2 py-0.5 text-[10px] text-accent/85">
                    {r}
                  </span>
                ))}
              </div>
            )}
          </div>

          {error && <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200/90">{error}</div>}

          {loading && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i}>
                  <Skeleton className="aspect-[2/3] w-full rounded-[14px]" />
                  <Skeleton className="mt-2 h-3 w-3/4" />
                </div>
              ))}
            </div>
          )}

          {!loading && !items && (
            <EmptyState
              icon={<IconSparkles width={22} height={22} />}
              title="Tell us how tonight should feel"
              body="“Mind-bending”, “a beautiful emotional movie”, “romantic but not cheesy” — write it however it comes out. We'll read it, translate it into signals, and explain each pick."
            />
          )}

          {!loading && items && items.length === 0 && (
            <EmptyState
              title="No reading on that one"
              body="The catalogue came back empty. Try a broader feeling — “something emotional” or “make me laugh”."
            />
          )}

          {!loading && items && items.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item) => (
                <MoodCard key={`${item.type}-${item.id}`} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MoodCard({ item }: { item: SimilarItem }) {
  return (
    <div className="group">
      <Link
        href={`/title/${item.type}/${item.id}`}
        className="poster-tile block overflow-hidden rounded-[14px] border border-white/[0.07] bg-card"
      >
        <div className="relative aspect-[2/3] overflow-hidden">
          <div className="poster-art absolute inset-0">
            <Poster item={item} />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_52%,rgba(9,7,6,0.55)_100%)]" />
          <div className="poster-veil pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_36%,rgba(9,7,6,0.55)_66%,rgba(9,7,6,0.92)_100%)]" />
          <div className="absolute right-1.5 top-1.5">
            <MovieverseIconButton item={item} />
          </div>
          <div className="absolute inset-x-0 bottom-0 p-2">
            <p className="line-clamp-2 text-[11.5px] font-semibold leading-tight text-white">{item.title}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-white/45">
              {item.year ?? "—"}
              <PosterScore type={item.type} id={item.id} variant="inline" />
            </p>
          </div>
        </div>
      </Link>
      <div className="mt-2 flex flex-col gap-1.5">
        <p className="flex items-start gap-1.5 text-[10.5px] leading-snug text-accent/80">
          <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-accent/70" />
          <span className="line-clamp-2">
            {item.why[0] ? item.why[0] : item.genres.slice(0, 2).join(" · ")}
          </span>
        </p>
        <MovieverseCTA
          item={{
            id: item.id,
            type: item.type,
            title: item.title,
            year: item.year,
            overview: item.overview,
            poster: item.poster,
          }}
        />
      </div>
    </div>
  );
}
