"use client";

import { useEffect, useState } from "react";

export type PosterTint = {
  /** Solid colour, for text or dots. */
  hex: string;
  /** Low-alpha wash, for background glows. */
  soft: string;
  /** Slightly stronger wash for the core of a light. */
  glow: string;
};

export const FALLBACK_TINT: PosterTint = {
  hex: "#f5aa35",
  soft: "rgba(245, 170, 53, 0.18)",
  glow: "rgba(245, 170, 53, 0.32)",
};

const cache = new Map<string, PosterTint>();

const toTint = (r: number, g: number, b: number): PosterTint => {
  // Lift dark artwork so the hue reads as a glow rather than mud, then nudge it
  // 20% toward the house amber so a cold poster still sits in a warm room.
  const lift = (v: number) => Math.round(Math.min(255, v * 0.82 + 42));
  const warm = (v: number, towards: number) => Math.round(v * 0.8 + towards * 0.2);
  const [lr, lg, lb] = [warm(lift(r), 245), warm(lift(g), 170), warm(lift(b), 53)];
  const hex = `#${[lr, lg, lb].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  return {
    hex,
    soft: `rgba(${lr}, ${lg}, ${lb}, 0.17)`,
    glow: `rgba(${lr}, ${lg}, ${lb}, 0.3)`,
  };
};

/**
 * The dominant colour of a poster, used as a light wash behind the hero.
 * The image travels through /api/image so the canvas stays same-origin.
 */
export function usePosterTint(src: string | null | undefined): PosterTint {
  const [tint, setTint] = useState<PosterTint>(() => (src ? cache.get(src) ?? FALLBACK_TINT : FALLBACK_TINT));

  useEffect(() => {
    if (!src) return;
    const cached = cache.get(src);
    if (cached) {
      setTint(cached);
      return;
    }

    let cancelled = false;
    const image = new Image();
    image.decoding = "async";

    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 24;
        canvas.height = 36;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(image, 0, 0, 24, 36);
        const { data } = ctx.getImageData(0, 0, 24, 36);

        let r = 0;
        let g = 0;
        let b = 0;
        let weight = 0;

        for (let i = 0; i < data.length; i += 4) {
          const dr = data[i];
          const dg = data[i + 1];
          const db = data[i + 2];
          if (data[i + 3] < 200) continue;
          const max = Math.max(dr, dg, db);
          const min = Math.min(dr, dg, db);
          const saturation = (max - min) / 255;
          const luminance = (dr * 0.299 + dg * 0.587 + db * 0.114) / 255;
          // Ignore letterboxing and blown-out highlights; favour colour.
          if (luminance < 0.1 || luminance > 0.95) continue;
          const w = 0.4 + saturation * 1.8;
          r += dr * w;
          g += dg * w;
          b += db * w;
          weight += w;
        }

        if (weight <= 0) return;
        const next = toTint(Math.round(r / weight), Math.round(g / weight), Math.round(b / weight));
        cache.set(src, next);
        if (!cancelled) setTint(next);
      } catch {
        /* decode blocked — the warm fallback is fine */
      }
    };

    // Only 24×36 pixels are sampled, so fetch a small copy instead of the poster.
    const sample = src.replace(/\/t\/p\/(?:w\d+|original)\//, "/t/p/w185/");
    image.src = `/api/image?src=${encodeURIComponent(sample)}`;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return tint;
}
