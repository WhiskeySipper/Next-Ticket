"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DISCOVER_NAV, PERSONAL_NAV, PRIMARY_NAV, WORLD_MOVIES_NAV } from "@/lib/brand";
import type { NavItem } from "@/lib/brand";
import { IconClose, IconMenu, IconSearch, IconTicket } from "./icons";
import { SearchDialog } from "./search-dialog";
import { useIdentity } from "./identity";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="NEXT TICKET home">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-[#171006] shadow-[0_8px_24px_-10px_rgba(217,165,102,0.9)] transition group-hover:rotate-3">
        <IconTicket width={17} height={17} strokeWidth={1.9} />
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

function NavLink({ item, active, compact = false }: { item: NavItem; active: boolean; compact?: boolean }) {
  return (
    <Link
      href={item.href}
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

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const home = pathname === "/";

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
        bar: scrolled ? "border-b border-white/8 bg-[#0d0b09]/92 backdrop-blur-xl" : "border-b border-white/[0.06]",
        height: "h-[64px]",
        control: "h-8 w-8",
        profile: "h-8 w-8 text-[10px]",
        menuHeight: "h-[64px]",
        viewport: "h-[calc(100vh-64px)]",
        spacer: "h-[64px]",
      };

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-[100] transition-all duration-300 ${header.bar}`}>
        <div className={`mx-auto flex ${header.height} max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6`}>
          <BrandMark compact={home} />

          <nav className="hidden items-center lg:flex">
            {PRIMARY_NAV.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(item.href)} compact={home} />
            ))}
            <span className="mx-1.5 h-3.5 w-px bg-white/10" aria-hidden />
            <NavLink item={WORLD_MOVIES_NAV} active={isActive(WORLD_MOVIES_NAV.href)} compact={home} />
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setSearch(true)}
              className={`grid ${header.control} place-items-center rounded-full text-white/70 transition hover:bg-white/[0.06] hover:text-white`}
              aria-label="Search NEXT TICKET"
              title="Search (⌘K)"
            >
              <IconSearch width={16} height={16} />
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
          <div className={`flex ${header.menuHeight} items-center justify-between px-4`}>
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
      <div className={header.spacer} />
    </>
  );
}
