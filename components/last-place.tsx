"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const KEY = "next-ticket.last-place.v1";

/** A title page is never the place you came from, so it is not remembered. */
const isTitle = (path: string) => path.startsWith("/title/");

/** Mounted once in the layout: remembers the last real page in this tab. */
export function LastPlaceTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (isTitle(pathname)) return;
    try {
      window.sessionStorage.setItem(KEY, pathname + window.location.search);
    } catch {
      /* storage blocked — nothing to remember */
    }
  }, [pathname]);

  return null;
}

/** The page to go back to: the last one opened here, else the fallback. */
export function useLastPlace(fallback: string) {
  const [href, setHref] = useState(fallback);

  // Read once, on the client, so the first paint and the server agree.
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.sessionStorage.getItem(KEY);
    } catch {
      /* storage blocked — the fallback stands */
    }
    if (stored && stored.startsWith("/") && !isTitle(stored)) setHref(stored);
  }, []);

  return href;
}
