"use client";

import Link from "next/link";
import type { TitleLite } from "@/lib/types";
import { IconPlay } from "./icons";
import { PosterScore } from "./poster-score";
import { MovieverseIconButton } from "./movieverse";
import { Poster } from "./poster";
import { keyOf, useStore } from "./store";

export function TitleCard({
  item,
  className = "",
  showActions = true,
  fill = false,
}: {
  item: TitleLite;
  className?: string;
  showActions?: boolean;
  fill?: boolean;
}) {
  const href = `/title/${item.type}/${item.id}`;
  const { recordView } = useStore();

  return (
    <div
      className={`poster-card group relative shrink-0 ${fill ? "w-full" : "w-[44vw] sm:w-[168px] lg:w-[198px]"} ${className}`}
    >
      <Link
        href={href}
        onClick={() => recordView(item)}
        className="block rounded-[12px] outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
      >
        <div className="poster-tile relative aspect-[2/3] overflow-hidden rounded-[12px] border border-white/[0.08] bg-card">
          <div className="poster-art absolute inset-0">
            <Poster item={item} sizes="(max-width: 640px) 44vw, (max-width: 1024px) 168px, 198px" />
          </div>

          {/* a soft sheen of light across the artwork */}
          <div className="pointer-events-none absolute inset-0 z-10 -translate-x-[130%] bg-[linear-gradient(115deg,transparent_38%,rgba(255,224,170,0.13)_50%,transparent_62%)] transition-transform duration-[900ms] ease-out group-hover:translate-x-[130%]" />

          {/* warm darkening that lifts the revealed title off the art */}
          <div className="poster-veil pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(9,7,6,0.62)_70%,rgba(9,7,6,0.95)_100%)]" />

          <div className="absolute left-2 top-2">
            <PosterScore type={item.type} id={item.id} />
          </div>

          <div className="poster-reveal absolute inset-x-0 bottom-0 p-2.5">
            <p className="line-clamp-2 text-[12.5px] font-semibold leading-tight text-white">{item.title}</p>
            <p className="mt-0.5 text-[10px] text-white/60">
              {item.year ?? "—"}
              {item.genres[0] ? ` · ${item.genres[0]}` : ""}
            </p>
            <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-accent-2">
              <IconPlay width={9} height={9} fill="currentColor" /> Open
            </span>
          </div>
        </div>
      </Link>

      <div className="poster-caption mt-2 px-0.5">
        <p className="line-clamp-1 text-[12.5px] font-medium text-white/90 transition group-hover:text-white">
          {item.title}
        </p>
        <p className="mt-0.5 line-clamp-1 text-[10.5px] text-white/40">
          {item.year ?? "—"}
          {item.genres[0] ? ` · ${item.genres[0]}` : ""}
        </p>
      </div>

      {showActions && (
        <div className="absolute right-2 top-2">
          <MovieverseIconButton item={item} />
        </div>
      )}
    </div>
  );
}

export function MiniTitleRow({ item, note }: { item: TitleLite; note?: string }) {
  const href = `/title/${item.type}/${item.id}`;
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-transparent p-1.5 transition hover:border-white/10 hover:bg-white/[0.03]"
    >
      <div className="h-16 w-11 shrink-0 overflow-hidden rounded-md border border-white/10">
        <Poster item={item} compact sizes="44px" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-white group-hover:text-accent">{item.title}</p>
        <p className="truncate text-[11px] text-muted">
          {item.year ?? "—"}
          {note ? ` · ${note}` : item.genres[0] ? ` · ${item.genres[0]}` : ""}
        </p>
      </div>
    </Link>
  );
}

export const cardKey = keyOf;
