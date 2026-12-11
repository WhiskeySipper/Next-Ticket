"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconFilm, IconMap, IconPlay, IconSparkles, IconTicket } from "./icons";

/** The phone app bar: the five shelves a ticket-holder browses most. */
const TABS = [
  { href: "/", label: "Discover", Icon: IconTicket },
  { href: "/movies", label: "Movies", Icon: IconFilm },
  { href: "/tv", label: "TV Shows", Icon: IconPlay },
  { href: "/anime", label: "Anime", Icon: IconSparkles },
  { href: "/platforms", label: "Platforms", Icon: IconMap },
];

const BAR_HEIGHT = "calc(56px + env(safe-area-inset-bottom))";

export function MobileTabBar() {
  const pathname = usePathname();

  // Title pages run their trailer edge-to-edge, the same as the top bar.
  if (pathname.startsWith("/title/")) return null;

  return (
    <>
      <div aria-hidden className="lg:hidden" style={{ height: BAR_HEIGHT }} />
      <nav
        aria-label="App tabs"
        className="fixed inset-x-0 bottom-0 z-[110] border-t border-white/10 bg-[#0d0b09] lg:hidden"
        style={{ height: BAR_HEIGHT, transform: "translateZ(0)", contain: "layout paint" }}
      >
        <div className="mx-auto flex h-14 max-w-[560px] items-stretch">
          {TABS.map(({ href, label, Icon }) => {
            const active =
              href === "/"
                ? pathname === "/"
                : href === "/platforms"
                  ? pathname.startsWith("/platform")
                  : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 pb-1.5 pt-2 text-[9px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap leading-none ${
                  active ? "text-accent" : "text-white/45"
                }`}
              >
                <Icon width={20} height={20} strokeWidth={active ? 2 : 1.6} />
                {label}
                {active && <span className="absolute top-0 h-[2px] w-6 rounded-full bg-accent" />}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}