"use client";

import { useEffect, useState } from "react";

/** key -> IMDb score, or null when the title has none. */
const cache = new Map<string, number | null>();
const waiters = new Map<string, Set<(score: number | null) => void>>();
const queue = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;

async function flush() {
  timer = null;
  const keys = [...queue].slice(0, 20);
  keys.forEach((k) => queue.delete(k));
  if (keys.length === 0) return;

  let ratings: Record<string, number> = {};
  try {
    const res = await fetch(`/api/imdb?items=${encodeURIComponent(keys.join(","))}`, { cache: "force-cache" });
    if (res.ok) ratings = ((await res.json()) as { ratings?: Record<string, number> }).ratings ?? {};
  } catch {
    /* unknown scores stay unknown — never invented */
  }

  for (const key of keys) {
    const score = typeof ratings[key] === "number" ? ratings[key] : null;
    cache.set(key, score);
    waiters.get(key)?.forEach((fn) => fn(score));
    waiters.delete(key);
  }

  if (queue.size > 0 && timer === null) timer = setTimeout(flush, 40);
}

/**
 * IMDb score for one poster. Requests are batched and only sent once the
 * anchor scrolls near the viewport (twenty titles per call).
 */
export function useImdbScore(
  type: string,
  id: number,
  anchor: { readonly current: Element | null },
): number | null | undefined {
  const key = `${type}:${id}`;
  const [score, setScore] = useState<number | null | undefined>(() => cache.get(key));

  useEffect(() => {
    if (cache.has(key)) {
      setScore(cache.get(key) ?? null);
      return;
    }

    const el = anchor.current;
    if (!el) return;

    const wake = () => {
      if (cache.has(key)) {
        setScore(cache.get(key) ?? null);
        return;
      }
      const set = waiters.get(key) ?? new Set<(value: number | null) => void>();
      set.add(setScore);
      waiters.set(key, set);
      queue.add(key);
      if (timer === null) timer = setTimeout(flush, 40);
    };

    // Cards already on screen start immediately; the observer only handles the
    // rest as they scroll in. (Background tabs throttle IO callbacks.)
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 300 && rect.bottom > -300) {
      wake();
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      wake();
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting || e.intersectionRatio > 0)) {
          io.disconnect();
          wake();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      waiters.get(key)?.delete(setScore);
    };
  }, [key, anchor]);

  return score;
}
