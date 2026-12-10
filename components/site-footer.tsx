import Link from "next/link";
import { BRAND, DISCOVER_NAV, PERSONAL_NAV, PRIMARY_NAV } from "@/lib/brand";
import { IconTicket } from "./icons";

export function SiteFooter() {
  return (
    <footer className="relative mt-14 border-t border-white/8 bg-[#0b0b0a] sm:mt-24">
      <div
        className="h-2 w-full opacity-60"
        style={{
          backgroundImage: "radial-gradient(circle at center, #0d0b09 3px, transparent 3.2px)",
          backgroundSize: "16px 100%",
          backgroundColor: "#1b1917",
        }}
      />
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-[#171006]">
                <IconTicket width={18} height={18} />
              </span>
              <span className="font-[family-name:var(--font-display)] text-lg tracking-tight text-white">NEXT TICKET</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              {BRAND.tagline} A cinema lobby for the indecisive — find the film that fits tonight.
            </p>
            <p className="mt-4 font-[family-name:var(--font-display)] text-sm italic text-accent/70">{BRAND.secondary}</p>
          </div>

          {[
            { title: "Browse", links: PRIMARY_NAV },
            { title: "Discover", links: DISCOVER_NAV },
            { title: "Yours", links: PERSONAL_NAV },
          ].map((col) => (
            <div key={col.title} className="hidden md:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-white/65 transition hover:text-accent">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/8 pt-6 sm:mt-12 text-[11px] leading-relaxed text-white/30 sm:flex-row sm:items-center sm:justify-between">
          <p>
            This product uses the TMDB API but is not endorsed or certified by TMDB. Ratings are shown per source and never
            combined.
          </p>
          <p className="shrink-0">© {new Date().getFullYear()} NEXT TICKET · Admit two.</p>
        </div>
      </div>
    </footer>
  );
}
