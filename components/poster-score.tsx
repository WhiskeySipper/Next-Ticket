"use client";

import { useRef } from "react";
import { useImdbScore } from "@/lib/use-imdb-score";
import { IconStar } from "./icons";

/** The provider gives a release date that is still in the future. */
function notOutYet(releaseDate?: string | null): boolean {
  if (!releaseDate) return false;
  const at = Date.parse(releaseDate);
  return Number.isFinite(at) && at > Date.now();
}

/**
 * Score for a poster card. Shows the IMDb score when the provider has one, the
 * TMDB score while IMDb loads and when it has none, and "Unreleased" for a title
 * whose release date has not come. A title with no score at all shows nothing,
 * so no number is ever invented.
 */
export function PosterScore({
  type,
  id,
  vote = null,
  releaseDate = null,
  variant = "chip",
}: {
  type: string;
  id: number;
  vote?: number | null;
  releaseDate?: string | null;
  variant?: "chip" | "inline";
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const soon = notOutYet(releaseDate);
  // Nothing to look up before the release, so the call stays home.
  const score = useImdbScore(type, id, anchor, !soon);

  if (soon) {
    if (variant === "inline") {
      return (
        <span className="inline-flex items-center text-white/45">
          <span className="mr-0.5 text-white/25">·</span>
          Unreleased
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-md bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em] text-white/70 backdrop-blur-sm">
        Unreleased
      </span>
    );
  }

  const value = score ?? vote;
  const label = typeof score === "number" ? "IMDb" : "TMDB";

  if (typeof value !== "number") {
    // Invisible anchor: the request waits until this poster nears the viewport.
    return <span ref={anchor} aria-hidden className="pointer-events-none block h-px w-px opacity-0" />;
  }

  if (variant === "inline") {
    return (
      <span className="inline-flex items-center gap-0.5 text-white/60">
        <span className="mr-0.5 text-white/25">·</span>
        <IconStar width={9} height={9} className="text-accent" fill="currentColor" />
        {value.toFixed(1)}
        <span className="text-[7.5px] font-medium uppercase tracking-[0.08em] text-white/35">{label}</span>
      </span>
    );
  }

  return (
    <span
      ref={anchor}
      className="anim-fade-up inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur-sm"
    >
      <IconStar width={9} height={9} className="text-accent" fill="currentColor" />
      {value.toFixed(1)}
      <span className="text-[7.5px] font-medium uppercase tracking-[0.08em] text-white/40">{label}</span>
    </span>
  );
}
