"use client";

import Link from "next/link";
import type { SimilarItem } from "@/lib/types";
import { IconChevronRight } from "./icons";
import { MovieverseCTA, MovieverseIconButton } from "./movieverse";
import { PosterScore } from "./poster-score";
import { Poster } from "./poster";
import { useStore } from "./store";

export function SimilarCard({ item, rank }: { item: SimilarItem; rank?: number }) {
  const { recordView } = useStore();
  return (
    <article className="group relative flex gap-3 rounded-xl border border-white/[0.07] bg-[#141312] p-2.5 transition hover:border-accent/30 hover:bg-[#171614]">
      <Link
        href={`/title/${item.type}/${item.id}`}
        prefetch={false}
        onClick={() => recordView(item)}
        className="poster-tile relative h-[138px] w-[92px] shrink-0 overflow-hidden rounded-lg border border-white/10"
      >
        <Poster item={item} compact sizes="92px" className="poster-art" />
        {rank !== undefined && (
          <span className="absolute left-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-black/75 text-[8px] font-bold text-accent">
            {rank}
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-1.5">
          <Link href={`/title/${item.type}/${item.id}`} prefetch={false} onClick={() => recordView(item)} className="min-w-0">
            <h3 className="truncate text-[14px] font-semibold leading-tight text-white transition group-hover:text-accent">
              {item.title}
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-white/40">
              {item.year ?? "—"}
              <PosterScore type={item.type} id={item.id} vote={item.vote} releaseDate={item.releaseDate} variant="inline" />
              {item.type === "tv" && <span className="text-white/25">· TV</span>}
            </p>
          </Link>
          <div className="shrink-0">
            <MovieverseIconButton item={item} />
          </div>
        </div>

        <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-white/45">{item.overview}</p>

        {item.why.length > 0 && (
          <div className="mt-1.5">
            <p className="text-[9.5px] uppercase tracking-[0.14em] text-white/25">Why it matches</p>
            <ul className="mt-1 space-y-0.5">
              {item.why.slice(0, 3).map((w) => (
                <li key={w} className="flex items-start gap-1 text-[10.5px] leading-snug text-accent/80">
                  <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-accent/70" />
                  <span className="line-clamp-1">{w}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto flex items-center gap-1.5 pt-2">
          <MovieverseCTA
            item={{
              id: item.id,
              type: item.type,
              title: item.title,
              year: item.year,
              overview: item.overview,
              poster: item.poster,
            }}
          />
          <Link
            href={`/title/${item.type}/${item.id}`}
            prefetch={false}
            aria-label={`Open ${item.title}`}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 text-white/45 transition hover:border-accent/40 hover:text-accent"
          >
            <IconChevronRight width={12} height={12} />
          </Link>
        </div>
      </div>
    </article>
  );
}
