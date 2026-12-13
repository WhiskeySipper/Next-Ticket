"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const KEY = "next-ticket.last-place.v1";

/** A title page is never the place you came from, so it is not remembered. */
const isTitle = (path: string) => path.startsWith("/title/");

/** The page names used by the tabs and the nav, so the label matches the page. */
const NAMES: Record<string, string> = {
  "/": "the lobby",
  "/movies": "Movies",
  "/tv": "TV Shows",
  "/anime": "Anime",
  "/platforms": "Platforms",
  "/movie-map": "Movie Map",
  "/world-movies": "Movie Globe",
  "/movies-like": "Movies Like",
  "/profile": "Profile",
  "/search": "Search",
  "/blend": "Blend",
  "/pick": "Pick",
};

function labelFor(href: string) {
  const path = href.split("?")[0].replace(/\/$/, "") || "/";
  return `Back to ${NAMES[path] ?? "the lobby"}`;
}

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

/** Where to go back to, and what to call it: the last page here, else Browse. */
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

  return { href, label: labelFor(href) };
}
