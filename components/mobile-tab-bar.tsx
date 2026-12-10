"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconFilm, IconShuffle, IconTicket, IconTicketStar, IconUsers } from "./icons";

/** The phone app bar: the five places a ticket-holder goes most. */
const TABS = [
  { href: "/", label: "Discover", Icon: IconTicket },
  { href: "/movies", label: "Movies", Icon: IconFilm },
  { href: "/pick", label: "Pick", Icon: IconShuffle },
  { href: "/blend", label: "Blend", Icon: IconUsers },
  { href: "/profile", label: "Profile", Icon: IconTicketStar },
];

export function MobileTabBar() {
  const pathname = usePathname();

  // Title pages run their trailer edge-to-edge, the same as the top bar.
  if (pathname.startsWith("/title/")) return null;

  return (
    <>
      <div
        aria-hidden
        className="h-[calc(56px+env(safe-area-inset-bottom))] bg-[#0b0b0a] lg:hidden"
      />
      <nav
        aria-label="App tabs"
        className="fixed inset-x-0 bottom-0 z-[110] border-t border-white/[0.07] bg-[#0d0b09]/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex max-w-[560px] items-stretch">
          {TABS.map(({ href, label, Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 pb-1.5 pt-2 text-[9px] font-semibold uppercase tracking-[0.08em] transition ${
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
