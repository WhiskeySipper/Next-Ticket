"use client";

import { useState } from "react";
import type { TitleLite } from "@/lib/types";

const PALETTES: [string, string][] = [
  ["#3a2410", "#0d0a07"],
  ["#132a33", "#080d10"],
  ["#2c1230", "#0d0710"],
  ["#1d2b16", "#080c06"],
  ["#33151a", "#0f0708"],
  ["#1b1d38", "#07070f"],
  ["#2e2416", "#0f0c07"],
  ["#22222a", "#08080a"],
];

/**
 * TMDB serves every artwork at /t/p/{size}/. Swapping that segment lets one URL
 * carry a whole srcset, so a 44px thumb never downloads a 500px poster.
 */
const TMDB_SIZE = /\/t\/p\/(?:w\d+|original)\//;

/** The same artwork at another TMDB size; other hosts pass through untouched. */
export function tmdbImage(src: string, size: string): string {
  return TMDB_SIZE.test(src) ? src.replace(TMDB_SIZE, `/t/p/${size}/`) : src;
}

export function tmdbSrcSet(src: string | null | undefined, widths: number[]): string | undefined {
  if (!src || !TMDB_SIZE.test(src)) return undefined;
  return widths.map((w) => `${tmdbImage(src, `w${w}`)} ${w}w`).join(", ");
}

const POSTER_WIDTHS = [92, 154, 185, 342, 500];
const BACKDROP_WIDTHS = [300, 780, 1280];

/** Artwork we can render ourselves, used only when no poster URL exists. */
function DrawnPoster({ item, compact }: { item: TitleLite; compact?: boolean }) {
  const [a, b] = PALETTES[Math.abs(item.id) % PALETTES.length];
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden p-4 text-left"
      style={{ background: `radial-gradient(120% 90% at 25% 10%, ${a} 0%, ${b} 70%)` }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(115deg, rgba(255,255,255,0.5) 0 1px, transparent 1px 9px)",
        }}
      />
      <div className="relative flex items-center justify-between text-[9px] font-medium uppercase tracking-[0.22em] text-white/45">
        <span>Next Ticket</span>
        <span>{item.year ?? "—"}</span>
      </div>
      <div className="relative">
        <p className="font-[family-name:var(--font-display)] text-[clamp(15px,1.35vw,22px)] leading-[1.1] text-white/90">
          {item.title}
        </p>
        <p className="mt-2 text-[9px] uppercase tracking-[0.18em] text-white/35">
          {item.genres.slice(0, 2).join(" · ") || "Artwork pending"}
        </p>
      </div>
      {!compact && (
        <div className="relative h-8 w-full opacity-60">
          <div
            className="absolute inset-x-0 bottom-0 h-3"
            style={{
              backgroundImage: "radial-gradient(circle at center, #0d0a07 2.4px, transparent 2.6px)",
              backgroundSize: "10px 100%",
            }}
          />
        </div>
      )}
    </div>
  );
}

export function Poster({
  item,
  sizes = "(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 220px",
  compact,
  className = "",
  priority,
}: {
  item: TitleLite;
  sizes?: string;
  compact?: boolean;
  className?: string;
  priority?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const src = item.poster;

  return (
    <div className={`relative h-full w-full overflow-hidden bg-[#141312] ${className}`}>
      {src && !broken ? (
        <img
          src={src}
          srcSet={tmdbSrcSet(src, POSTER_WIDTHS)}
          alt={item.title}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <DrawnPoster item={item} compact={compact} />
      )}
    </div>
  );
}

export function BackdropArt({ item, className = "" }: { item: TitleLite; className?: string }) {
  const [broken, setBroken] = useState(false);
  const src = item.backdrop;
  if (!src || broken) {
    return (
      <div className={`h-full w-full ${className}`} aria-hidden>
        <DrawnPoster item={item} compact />
      </div>
    );
  }
  return (
    <img
      src={src}
      srcSet={tmdbSrcSet(src, BACKDROP_WIDTHS)}
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1000px"
      alt=""
      onError={() => setBroken(true)}
      className={`h-full w-full object-cover ${className}`}
      loading="eager"
      decoding="async"
    />
  );
}
