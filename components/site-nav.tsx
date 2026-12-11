"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DISCOVER_NAV, PERSONAL_NAV, PRIMARY_NAV, WORLD_MOVIES_NAV } from "@/lib/brand";
import type { NavItem } from "@/lib/brand";
import { IconClose, IconMenu, IconSearch } from "./icons";
import { INTRO_ART_KEY } from "./screen-intro";
import { SearchDialog } from "./search-dialog";
import { TicketMark } from "./ticket-mark";
import { useIdentity } from "./identity";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="NEXT TICKET home">
      <span className="grid h-8 w-8 place-items-center transition duration-300 group-hover:-rotate-6">
        <TicketMark className="h-[26px] w-[26px] drop-shadow-[0_6px_14px_rgba(240,180,95,0.35)]" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[0.01em] text-white">
          NEXT TICKET
        </span>
        {!compact && (
          <span className="mt-1 text-[7px] font-medium uppercase tracking-[0.34em] text-white/30">
            Two tickets · infinite stories
          </span>
        )}
      </span>
    </Link>
  );
}

function NavLink({
  item,
  active,
  compact = false,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  compact?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={item.href}
      onClick={onClick}
      className={`relative ${compact ? "px-2.5 py-1.5 text-[11.5px]" : "px-3 py-2 text-[12.5px]"} font-medium transition ${
        active ? "text-accent" : "text-white/65 hover:text-white"
      }`}
    >
      {item.label}
      {active && <span className="absolute inset-x-2.5 -bottom-1 h-[2px] rounded-full bg-accent" />}
    </Link>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const { identity } = useIdentity();
  const who = identity?.who ?? "Guest";
  const initial = who === "Guest" ? "G" : who.charAt(0);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenu(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && !/input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? ""))
      ) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu]);

  // The lobby is both home and the Discover tab. Only a tap on Discover shows
  // the magnifier there; a plain visit shows the ticket.
  const openDiscover = () => {
    try {
      window.sessionStorage.setItem(INTRO_ART_KEY, "discover");
    } catch {
      /* storage blocked — the lobby shows its ticket */
    }
  };

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : href === "/platforms"
        ? pathname.startsWith("/platform")
        : pathname.startsWith(href);
  const home = pathname === "/";
  // Title pages run their trailer edge-to-edge; the chrome would only get in the way.
  const immersive = pathname.startsWith("/title/");

  // Compact glassy styling for the homepage; standard styling elsewhere.
  const header = home
    ? {
        bar: scrolled
          ? "border-b border-white/[0.06] bg-[#0d0b09]/75 backdrop-blur-xl"
          : "border-b border-white/[0.04] bg-gradient-to-b from-[#0d0b09]/55 to-transparent backdrop-blur-md",
        height: "h-12",
        control: "h-7 w-7",
        profile: "h-7 w-7 text-[9px]",
        menuHeight: "h-12",
        viewport: "h-[calc(100vh-48px)]",
        spacer: "h-12",
      }
    : {
        bar: scrolled
          ? "border-b border-white/[0.07] bg-[#0d0b09]/90 backdrop-blur-xl"
          : "bg-[linear-gradient(180deg,rgba(13,11,9,0.72)_0%,rgba(13,11,9,0.28)_70%,transparent_100%)]",
        height: "h-14",
        control: "h-8 w-8",
        profile: "h-8 w-8 text-[10px]",
        menuHeight: "h-14",
        viewport: "h-[calc(100vh-56px)]",
        spacer: "h-14",
      };

  if (immersive) return null;

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-[100] pt-[env(safe-area-inset-top)] transition-all duration-300 ${header.bar}`}>
        <div className={`relative mx-auto flex ${header.height} max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6`}>
          <BrandMark compact />

          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center lg:flex">
            {PRIMARY_NAV.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={isActive(item.href)}
                compact={home}
                onClick={item.href === "/" ? openDiscover : undefined}
              />
            ))}
            <span className="mx-1.5 h-3.5 w-px bg-white/10" aria-hidden />
            <NavLink item={WORLD_MOVIES_NAV} active={isActive(WORLD_MOVIES_NAV.href)} compact={home} />
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setSearch(true)}
              className={`grid ${header.control} place-items-center rounded-full text-white/75 lg:hidden`}
              aria-label="Search movies, shows, people"
            >
              <IconSearch width={17} height={17} />
            </button>

            <Link
              href="/profile"
              className={`relative grid ${header.profile} place-items-center overflow-hidden rounded-full border border-white/15 bg-[linear-gradient(150deg,#4a3a28,#1b1714)] font-bold text-white/85 transition hover:border-accent/50`}
              aria-label={`Signed in as ${who} — your profile`}
              title={`Signed in as ${who}`}
            >
              {initial}
            </Link>

            <button
              onClick={() => setMenu(true)}
              className={`grid ${header.control} place-items-center rounded-full text-white/80 lg:hidden`}
              aria-label="Open menu"
            >
              <IconMenu width={18} height={18} />
            </button>
          </div>
        </div>
      </header>

      {menu && (
        <div className="fixed inset-0 z-[130] bg-[#0d0b09] lg:hidden">
          <div className={`flex ${header.menuHeight} items-center justify-between px-4 pt-[env(safe-area-inset-top)]`}>
            <BrandMark compact />
            <button
              onClick={() => setMenu(false)}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/10"
              aria-label="Close menu"
            >
              <IconClose width={18} height={18} />
            </button>
          </div>
          <div className={`${header.viewport} overflow-y-auto px-4 pb-16`}>
            <button
              onClick={() => {
                setMenu(false);
                setSearch(true);
              }}
              className="mb-6 flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#141312] px-4 py-3 text-sm text-white/60"
            >
              <IconSearch width={16} height={16} className="text-accent" /> Search movies, shows, people…
            </button>

            {[
              { title: "Browse", items: PRIMARY_NAV },
              { title: "Discovery tools", items: DISCOVER_NAV },
              { title: "Yours", items: PERSONAL_NAV },
            ].map((group) => (
              <div key={group.title} className="mb-7">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">{group.title}</p>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={item.href === "/" ? openDiscover : undefined}
                      className={`flex items-center justify-between rounded-xl px-3 py-3 text-[15px] ${
                        isActive(item.href) ? "bg-white/[0.05] text-accent" : "text-white/85"
                      }`}
                    >
                      {item.label}
                      <span className="text-[11px] text-white/30">{item.note}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <SearchDialog open={search} onClose={() => setSearch(false)} />
      <div className={`${header.spacer} pt-[env(safe-area-inset-top)]`} />
    </>
  );
}
