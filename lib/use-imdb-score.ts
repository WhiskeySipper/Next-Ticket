"use client";

import { useEffect, useState } from "react";

/** key -> IMDb score. A missing score is not kept: it may be a dropped call. */
const cache = new Map<string, number>();
/** key -> when a lookup came back empty, so the card can ask again later. */
const missAt = new Map<string, number>();
const waiters = new Map<string, Set<(score: number | null) => void>>();
const queue = new Set<string>();
/** Keys that already got their one extra chance on this page view. */
const retried = new Set<string>();

/** Small batches answer sooner: one slow title cannot hold up a whole rail. */
const BATCH = 12;
const PARALLEL = 1;
const DELAY_MS = 16;
/** Wait a moment before asking again for a score that came back empty. */
const RETRY_MS = 12_000;

let timer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
const laterKeys = new Set<string>();
let running = 0;

function schedule() {
  if (timer === null && running < PARALLEL && queue.size > 0) timer = setTimeout(flush, DELAY_MS);
}

function queueLater(keys: string[]) {
  keys.forEach((k) => laterKeys.add(k));
  if (retryTimer !== null) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    laterKeys.forEach((k) => queue.add(k));
    laterKeys.clear();
    schedule();
  }, RETRY_MS);
}

async function flush() {
  timer = null;
  const keys = [...queue].slice(0, BATCH);
  keys.forEach((k) => queue.delete(k));
  if (keys.length === 0) return;

  running += 1;
  let ratings: Record<string, number> = {};
  try {
    const res = await fetch(`/api/imdb?v=2&items=${encodeURIComponent(keys.join(","))}`);
    if (res.ok) ratings = ((await res.json()) as { ratings?: Record<string, number> }).ratings ?? {};
  } catch {
    /* unknown scores stay unknown — never invented */
  } finally {
    running -= 1;
  }

  const again: string[] = [];
  for (const key of keys) {
    const value = ratings[key];
    if (typeof value === "number") {
      cache.set(key, value);
      missAt.delete(key);
      waiters.get(key)?.forEach((fn) => fn(value));
      waiters.delete(key);
      continue;
    }

    // Empty can mean "no score" or "call dropped", so try once more before
    // showing the TMDB fallback as final. The card keeps its waiter meanwhile.
    missAt.set(key, Date.now());
    if (!retried.has(key)) {
      retried.add(key);
      again.push(key);
      continue;
    }
    waiters.get(key)?.forEach((fn) => fn(null));
    waiters.delete(key);
  }

  if (again.length > 0) queueLater(again);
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
      setScore(cache.get(key));
      return;
    }

    const seen = missAt.get(key);
    if (seen !== undefined) {
      setScore(null);
      return;
    }

    const el = anchor.current;
    if (!el) return;

    const wake = () => {
      if (cache.has(key)) {
        setScore(cache.get(key));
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
    if (rect.top < window.innerHeight + 600 && rect.bottom > -600 && rect.left < window.innerWidth + 900) {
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
      // A rail runs sideways, so the margin is wide on the left and right too.
      { rootMargin: "600px 900px" },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      waiters.get(key)?.delete(setScore);
    };
  }, [key, anchor, enabled]);

  return score;
}
