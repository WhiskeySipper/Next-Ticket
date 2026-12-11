"use client";

import { useRef, type ReactNode } from "react";
import type { Section } from "@/lib/types";
import { IconChevronLeft, IconChevronRight } from "./icons";
import { TitleCard } from "./title-card";
import { SectionHeading } from "./ui";

export function Scroller({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  const slide = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.82, 260), behavior: "smooth" });
  };

  return (
    <div className="group/scroller relative">
      <div
        ref={ref}
        className={`no-scrollbar christmas-rail -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-smooth px-4 pb-4 pt-5 sm:mx-0 sm:px-0 ${className}`}
      >
        {children}
      </div>
      <button
        type="button"
        aria-label="Scroll left"
        onClick={() => slide(-1)}
        className="absolute -left-5 top-[40%] hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-[#0f0e0d]/90 text-white/70 backdrop-blur transition hover:border-accent/50 hover:text-accent group-hover/scroller:opacity-100 lg:grid lg:opacity-0"
      >
        <IconChevronLeft width={16} height={16} />
      </button>
      <button
        type="button"
        aria-label="Scroll right"
        onClick={() => slide(1)}
        className="absolute -right-5 top-[40%] hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-[#0f0e0d]/90 text-white/70 backdrop-blur transition hover:border-accent/50 hover:text-accent group-hover/scroller:opacity-100 lg:grid lg:opacity-0"
      >
        <IconChevronRight width={16} height={16} />
      </button>
    </div>
  );
}

export function TitleRow({
  section,
  emoji,
  aside,
}: {
  section: Section;
  emoji?: string;
  aside?: ReactNode;
}) {
  if (!section.items.length) return null;

  const rail = (
    <Scroller>
      {section.items.map((item) => (
        <div key={`${item.type}-${item.id}`} className="snap-start">
          <TitleCard item={item} />
        </div>
      ))}
    </Scroller>
  );

  return (
    <section className="anim-fade-up">
      <SectionHeading emoji={emoji} title={section.title} blurb={section.blurb} href={section.href} />
      {aside ? (
        // minmax(0,1fr) on the base column: an auto column sized itself to the
        // rail's cards and pushed the row ~3000px wide on phones.
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          {rail}
          <div className="hidden lg:block">{aside}</div>
        </div>
      ) : (
        rail
      )}
    </section>
  );
}
