"use client";

import Link from "next/link";
import { useState } from "react";
import type { SimilarItem, TitleLite } from "@/lib/types";
import { Q_GENRES } from "@/lib/brand";
import { IconChevronRight, IconSparkles, IconUsers } from "./icons";
import { MovieSearch } from "./movie-search";
import { Poster } from "./poster";
import { SimilarCard } from "./similar-card";
import { PageHeader, Pill } from "./ui";

type Person = { name: string; genres: string[]; loved: TitleLite[] };

const emptyPerson = (name: string): Person => ({ name, genres: [], loved: [] });

/**
 * A person's taste is the chips they tapped plus the shelves of the films they
 * love, so a favourite film counts even when no chip was picked.
 */
const effectiveGenres = (person: Person): string[] =>
  Array.from(new Set([...person.genres, ...person.loved.flatMap((film) => film.genres ?? [])])).slice(0, 8);

export function BlendView() {
  const [a, setA] = useState<Person>(emptyPerson("You"));
  const [b, setB] = useState<Person>(emptyPerson("Them"));
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<SimilarItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ shared: string[]; onlyA: string[]; onlyB: string[]; score: number; pool: number } | null>(null);

  const toggleGenre = (p: "a" | "b", genre: string) => {
    const upd = (person: Person): Person => ({
      ...person,
      genres: person.genres.includes(genre) ? person.genres.filter((g) => g !== genre) : [...person.genres, genre].slice(0, 6),
    });
    p === "a" ? setA(upd(a)) : setB(upd(b));
  };

  const addLoved = (p: "a" | "b", item: TitleLite) => {
    const upd = (person: Person): Person => ({
      ...person,
      loved: person.loved.some((l) => l.id === item.id && l.type === item.type)
        ? person.loved
        : [...person.loved, item].slice(0, 3),
    });
    p === "a" ? setA(upd(a)) : setB(upd(b));
  };

  const blend = async () => {
    setLoading(true);
    setError(null);
    try {
      const genresA = effectiveGenres(a);
      const genresB = effectiveGenres(b);
      const shared = genresA.filter((g) => genresB.includes(g));
      const onlyA = genresA.filter((g) => !genresB.includes(g));
      const onlyB = genresB.filter((g) => !genresA.includes(g));

      const res = await fetch("/api/blend", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          nameA: a.name,
          nameB: b.name,
          genresA,
          genresB,
          lovedA: a.loved.map((l) => ({ type: l.type, id: l.id, title: l.title })),
          lovedB: b.loved.map((l) => ({ type: l.type, id: l.id, title: l.title })),
        }),
      });
      if (!res.ok) throw new Error("blend");
      const json = (await res.json()) as { items: SimilarItem[]; poolSize: number; confidence?: number };
      const scored = json.items ?? [];

      // Half the score is how much taste they genuinely share, half is how
      // strongly every recommendation is backed by both sides.
      const genreTotal = genresA.length + genresB.length;
      const genreScore = genreTotal ? (shared.length * 2) / genreTotal : 0.5;
      const confidence = typeof json.confidence === "number" ? json.confidence : 0;
      const score = scored.length ? Math.round(Math.min(0.99, genreScore * 0.5 + confidence * 0.5) * 100) : 0;

      setMatches(scored);
      setDetail({ shared, onlyA, onlyB, score, pool: json.poolSize ?? scored.length });
    } catch {
      setError("Blend couldn't load the catalogue. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const ready = a.genres.length + b.genres.length + a.loved.length + b.loved.length >= 2;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-10 sm:px-6">
      <PageHeader
        icon={<IconUsers width={13} height={13} />}
        eyebrow="Blend"
        title={
          <>
            Two tastebuds, <span className="text-accent">one ticket.</span>
          </>
        }
        blurb="Fill both sides honestly — the result is only as good as the taste you give it. Works for couples, flatmates and friends who argue about the queue."
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {[
          { p: a, side: "a" as const, label: "Ticket holder 1", accent: "accent" },
          { p: b, side: "b" as const, label: "Ticket holder 2", accent: "emerald" },
        ].map(({ p, side, label, accent }) => (
          <div key={side} className="rounded-2xl border border-white/[0.07] bg-[#121110] p-5">
            <div className="flex items-center justify-between">
              <p className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${accent === "accent" ? "text-accent/80" : "text-emerald-300/80"}`}>
                {label}
              </p>
              <span className="text-[10px] text-white/25">{effectiveGenres(p).length} genres · {p.loved.length} loves</span>
            </div>
            <input
              value={p.name}
              onChange={(e) => (side === "a" ? setA({ ...a, name: e.target.value }) : setB({ ...b, name: e.target.value }))}
              placeholder="Name"
              className="mt-3 w-full rounded-lg border border-white/10 bg-[#0f0e0d] px-3 py-2 text-[13px] text-white outline-none focus:border-accent/50"
            />

            <p className="mt-4 text-[10px] uppercase tracking-[0.16em] text-white/35">Favourite genres</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Q_GENRES.map((g) => (
                <Pill key={g} size="sm" active={p.genres.includes(g)} onClick={() => toggleGenre(side, g)}>
                  {g}
                </Pill>
              ))}
            </div>

            <p className="mt-4 text-[10px] uppercase tracking-[0.16em] text-white/35">Films they love (up to 3)</p>
            <div className="mt-2">
              <MovieSearch onSelect={(t) => addLoved(side, t)} placeholder="Add a film…" compact />
            </div>
            {p.loved.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.loved.map((l) => (
                  <button
                    key={`${l.type}-${l.id}`}
                    onClick={() =>
                      side === "a"
                        ? setA({ ...a, loved: a.loved.filter((x) => !(x.id === l.id && x.type === l.type)) })
                        : setB({ ...b, loved: b.loved.filter((x) => !(x.id === l.id && x.type === l.type)) })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2 py-1 text-[10px] text-white/60 hover:border-red-400/40"
                  >
                    {l.title} ✕
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-col items-center gap-2">
        <button
          onClick={blend}
          disabled={loading || !ready}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 text-[12px] font-bold uppercase tracking-[0.1em] text-[#171006] shadow-[0_16px_44px_-20px_rgba(217,165,102,0.9)] transition hover:bg-accent-2 disabled:opacity-40"
        >
          {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#171006]/30 border-t-[#171006]" /> : <IconSparkles width={15} height={15} />}
          Blend our taste
        </button>
        <p className="text-[11px] text-white/30">
          {!ready
            ? "Pick at least two signals across both sides"
            : matches
              ? "Blend again whenever you like — change anything above"
              : "Ready when you are"}
        </p>
      </div>

      {error && <div className="mt-6 rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-4 text-sm text-red-200/90">{error}</div>}

      {detail && matches && (
        <div className="mt-10">
          <div className="grid gap-4 rounded-2xl border border-white/10 bg-[linear-gradient(140deg,#1c1915_0%,#111111_60%,#0c0b0a_100%)] p-5 sm:grid-cols-[220px_1fr] sm:p-6">
            <div className="flex flex-col items-center justify-center rounded-xl border border-accent/20 bg-black/25 p-5 text-center">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Compatibility</p>
              <p className="mt-1 text-5xl font-semibold tracking-[-0.02em] text-accent">{detail.score}%</p>
              <p className="mt-2 text-[10px] leading-relaxed text-white/35">
                50% shared genres · 50% how strongly both sides back the picks
              </p>
            </div>
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-white">
                {a.name} + {b.name}
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-emerald-300/70">Shared</p>
                  <p className="mt-1 text-[12px] text-white/70">{detail.shared.length ? detail.shared.join(", ") : "No overlap yet"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/35">{a.name} only</p>
                  <p className="mt-1 text-[12px] text-white/70">{detail.onlyA.length ? detail.onlyA.join(", ") : "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/35">{b.name} only</p>
                  <p className="mt-1 text-[12px] text-white/70">{detail.onlyB.length ? detail.onlyB.join(", ") : "—"}</p>
                </div>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-white/30">
                Scored across {detail.pool} candidate titles. A film must sit on a shelf one of you chose, or in the orbit of a
                film you picked, and it must be backed by both sides. Extra points go to titles that land in a genre you both
                chose, and to titles both film lists point at.
              </p>
            </div>
          </div>

          <div className="mt-8">
            <h3 className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Films you&apos;ll both probably love</h3>
            {matches.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-white/45">
                Not enough overlap for a confident pick. Add a favourite film each — that&apos;s the strongest signal.
              </p>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {matches.slice(0, 10).map((m, i) => (
                  <SimilarCard key={`${m.type}-${m.id}`} item={m} rank={i + 1} />
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/pick" className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[11.5px] text-white/70 transition hover:border-accent/40 hover:text-accent">
              Let Pick For Me break the tie <IconChevronRight width={13} height={13} />
            </Link>
            <span className="inline-flex items-center gap-2 text-[11px] text-white/25">
              <span className="h-8 w-8 overflow-hidden rounded-full border border-white/10">
                {matches[0] && <Poster item={matches[0]} compact sizes="32px" />}
              </span>
              Start with #{1}: {matches[0]?.title}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
