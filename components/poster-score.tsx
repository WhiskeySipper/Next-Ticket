"use client";

import { useRef } from "react";
import { useImdbScore } from "@/lib/use-imdb-score";
import { IconStar } from "./icons";

/**
 * IMDb score for a poster card. Renders nothing until the score is known, so a
 * title without an IMDb entry never gets an invented number.
 */
export function PosterScore({
  type,
  id,
  variant = "chip",
}: {
  type: string;
  id: number;
  variant?: "chip" | "inline";
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const score = useImdbScore(type, id, anchor);

  if (typeof score !== "number") {
    // Invisible anchor: the request waits until this poster nears the viewport.
    return <span ref={anchor} aria-hidden className="pointer-events-none block h-px w-px opacity-0" />;
  }

  if (variant === "inline") {
    return (
      <span className="inline-flex items-center gap-0.5 text-white/60">
        <span className="mr-0.5 text-white/25">·</span>
        <IconStar width={9} height={9} className="text-accent" fill="currentColor" />
        {score.toFixed(1)}
        <span className="text-[7.5px] font-medium uppercase tracking-[0.08em] text-white/35">IMDb</span>
      </span>
    );
  }

  return (
    <span
      ref={anchor}
      className="anim-fade-up inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur-sm"
    >
      <IconStar width={9} height={9} className="text-accent" fill="currentColor" />
      {score.toFixed(1)}
      <span className="text-[7.5px] font-medium uppercase tracking-[0.08em] text-white/40">IMDb</span>
    </span>
  );
}
