"use client";

import { useEffect, useState } from "react";

/** key -> IMDb score, or null when the title has none. */
const cache = new Map<string, number | null>();
const waiters = new Map<string, Set<(score: number | null) => void>>();
const queue = new Set<string>();

/** Small batches answer sooner: one slow title cannot hold up a whole rail. */
const BATCH = 12;
const PARALLEL = 2;
const DELAY_MS = 16;

let timer: ReturnType<typeof setTimeout> | null = null;
let running = 0;

function schedule() {
  if (timer === null && running < PARALLEL && queue.size > 0) timer = setTimeout(flush, DELAY_MS);
}

async function flush() {
  timer = null;
  const keys = [...queue].slice(0, BATCH);
  keys.forEach((k) => queue.delete(k));
  if (keys.length === 0) return;

  running += 1;
  let ratings: Record<string, number> = {};
  try {
    const res = await fetch(`/api/imdb?items=${encodeURIComponent(keys.join(","))}`);
    if (res.ok) ratings = ((await res.json()) as { ratings?: Record<string, number> }).ratings ?? {};
  } catch {
    /* unknown scores stay unknown — never invented */
  } finally {
    running -= 1;
  }

  for (const key of keys) {
    const score = typeof ratings[key] === "number" ? ratings[key] : null;
    cache.set(key, score);
    waiters.get(key)?.forEach((fn) => fn(score));
    waiters.delete(key);
  }

  schedule();
}

/**
 * IMDb score for one poster. The first request goes out as soon as the card is
 * near the viewport; the rest follow as they scroll in.
 */
export function useImdbScore(
  type: string,
  id: number,
  anchor: { readonly current: Element | null },
  enabled = true,
): number | null | undefined {
  const key = `${type}:${id}`;
  const [score, setScore] = useState<number | null | undefined>(() => cache.get(key));

  useEffect(() => {
    if (!enabled) return;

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
      schedule();
    };

    // Cards already on screen start immediately; the observer only handles the
    // rest as they scroll in. (Background tabs throttle IO callbacks.)
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 600 && rect.bottom > -600) {
      wake();
      return () => {
        waiters.get(key)?.delete(setScore);
      };
    }

    if (typeof IntersectionObserver === "undefined") {
      wake();
      return () => {
        waiters.get(key)?.delete(setScore);
      };
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting || e.intersectionRatio > 0)) {
          io.disconnect();
          wake();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      waiters.get(key)?.delete(setScore);
    };
  }, [key, anchor, enabled]);

  return score;
}
