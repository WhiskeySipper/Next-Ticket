"use client";

import { useCallback, useEffect, useState } from "react";
import { BRAND } from "@/lib/brand";
import type { TitleLite } from "@/lib/types";
import { IconCheck, IconCopy, IconExternal, IconTicketAdd, IconTicketStar, IconClose } from "./icons";
import { ScreenIntro } from "./screen-intro";
import { useStore, useToast } from "./store";

type VerseSubject = Pick<TitleLite, "id" | "type" | "title" | "year" | "overview" | "poster"> & {
  imdbId?: string | null;
  rating?: number | null;
};

/** Prefilled add link. Movieverse handles the passcode and saves the title. */
export function movieverseAddUrl(item: Pick<VerseSubject, "title" | "year" | "imdbId">): string {
  const url = new URL(BRAND.movieverseUrl);
  url.searchParams.set("title", item.title);
  if (item.year) url.searchParams.set("year", String(item.year));
  if (item.imdbId) url.searchParams.set("imdbId", item.imdbId);
  return url.href;
}

/** The exact text handed to OUR MOVIEVERSE. Copy-only fallback for TV. */
export function movieverseClipboard(item: VerseSubject): string {
  return [
    `Title: ${item.title}`,
    `Year: ${item.year ?? "—"}`,
    `Type: ${item.type === "tv" ? "TV Series" : "Movie"}`,
    `TMDB ID: ${item.id}`,
    item.imdbId ? `IMDb ID: ${item.imdbId}` : null,
    item.poster ? `Poster: ${item.poster}` : null,
    "",
    "Overview:",
    item.overview || "—",
  ]
    .filter(Boolean)
    .join("\n");
}

export function MovieverseModal({
  item,
  open,
  onClose,
}: {
  item: VerseSubject;
  open: boolean;
  onClose: () => void;
}) {
  const { addVerse, hasVerse } = useStore();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const details = movieverseClipboard(item);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(details);
      setCopied(true);
      addVerse(item as TitleLite);
      toast.push("Details copied", `${item.title} is ready to paste into OUR MOVIEVERSE.`, "success");
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      toast.push("Copy blocked by the browser", "Select the details below and copy them manually.", "error");
    }
  }, [details, addVerse, item, toast]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Add to Our Movieverse">
      <button className="absolute inset-0 cursor-default" aria-label="Close" onClick={onClose} />
      <div className="anim-pop relative z-10 w-full max-w-xl overflow-hidden rounded-t-3xl border border-white/10 bg-[#151413] shadow-[0_40px_120px_-20px_rgba(0,0,0,1)] sm:rounded-3xl">
        <div
          className="h-2.5 w-full"
          style={{
            backgroundImage:
              "radial-gradient(circle at center, #0d0b09 3px, transparent 3.2px)",
            backgroundSize: "14px 100%",
            backgroundColor: "#245a4b",
          }}
        />
        <div className="flex items-start justify-between gap-4 px-6 pt-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-emerald-300/80">Our Movieverse</p>
            <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl text-white">Add it to Our Movieverse ❤️</h2>
          </div>
          <button onClick={onClose} className="rounded-full border border-white/10 p-2 text-white/60 transition hover:text-white" aria-label="Close">
            <IconClose width={16} height={16} />
          </button>
        </div>

        <div className="px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-4">
          <p className="text-sm leading-relaxed text-muted">
            Copy these TV details for reference when you open Movieverse.
          </p>

          <div className="mt-4 flex gap-3 rounded-2xl border border-white/10 bg-[#0f0e0d] p-3">
            {item.poster ? (
              <img src={item.poster} alt="" className="h-24 w-16 shrink-0 rounded-lg object-cover" />
            ) : (
              <div className="grid h-24 w-16 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-[10px] text-white/30">
                No art
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate font-medium text-white">{item.title}</p>
              <p className="mt-0.5 text-xs text-muted">
                {item.year ?? "Year unknown"} · {item.type === "tv" ? "TV Series" : "Movie"} · TMDB {item.id}
              </p>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/45">{item.overview || "No synopsis available."}</p>
            </div>
          </div>

          <pre className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-3 font-mono text-[11px] leading-relaxed text-white/60">
            {details}
          </pre>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              onClick={copy}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-[#052016] transition hover:bg-emerald-300"
            >
              {copied ? <IconCheck width={16} height={16} /> : <IconCopy width={16} height={16} />}
              {copied ? "Copied" : "Copy details"}
            </button>
            <a
              href={BRAND.movieverseUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                addVerse(item as TitleLite);
                toast.push("Our Movieverse opened", "Paste the copied details into the add form.");
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/15"
            >
              <IconExternal width={16} height={16} />
              Open Movieverse
            </a>
          </div>
          <p className="mt-3 text-center text-[11px] text-white/35">
            {hasVerse(item as TitleLite)
              ? "Already marked in your Movieverse list on this device."
              : "Marking it here keeps a local note of what you've added to Movieverse."}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Small ticket button used on cards. */
export function MovieverseIconButton({ item, className = "" }: { item: TitleLite; className?: string }) {
  const [open, setOpen] = useState(false);
  const [intro, setIntro] = useState(0);
  const [openAfterIntro, setOpenAfterIntro] = useState(false);
  const { hasVerse } = useStore();
  const marked = hasVerse(item);
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIntro((n) => n + 1);
          if (item.type === "movie") {
            // Open here, while the click still counts, then play the art.
            window.open(movieverseAddUrl(item), "_blank", "noopener,noreferrer");
            return;
          }
          setOpenAfterIntro(true);
        }}
        title="Add it to Our Movieverse ❤️"
        aria-label={`Add ${item.title} to Our Movieverse`}
        className={`grid h-8 w-8 place-items-center rounded-full border backdrop-blur transition ${
          marked
            ? "border-emerald-400/60 bg-emerald-400/20 text-emerald-200"
            : "border-white/15 bg-black/55 text-white/85 hover:border-emerald-300/60 hover:text-emerald-200"
        } ${className}`}
      >
        <IconTicketStar width={15} height={15} />
      </button>
      {intro > 0 && (
        <ScreenIntro
          key={intro}
          ready
          label="Movieverse"
          art="ticket"
          holdMs={1100}
          onDone={() => {
            if (openAfterIntro) setOpen(true);
            setOpenAfterIntro(false);
          }}
        />
      )}
      <MovieverseModal item={item} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Full-width CTA used on the details page and picker results. */
export function MovieverseCTA({ item, full = false }: { item: VerseSubject; full?: boolean }) {
  const [open, setOpen] = useState(false);
  const { hasVerse } = useStore();
  const marked = hasVerse(item as TitleLite);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (item.type === "movie") {
            window.open(movieverseAddUrl(item), "_blank", "noopener,noreferrer");
            return;
          }
          setOpen(true);
        }}
        className={`group inline-flex items-center justify-center gap-2.5 bg-accent text-[#171006] shadow-[0_14px_40px_-18px_rgba(217,165,102,0.95)] transition hover:bg-accent-2 ${
          full
            ? "w-full rounded-lg px-5 py-3.5 text-[12px] font-bold uppercase tracking-[0.1em]"
            : "whitespace-nowrap rounded-md px-3 py-2 text-[10px] font-bold uppercase tracking-[0.06em]"
        }`}
      >
        <IconTicketAdd width={full ? 16 : 13} height={full ? 16 : 13} className="transition group-hover:-rotate-6" />
        {marked ? (full ? "In Our Movieverse ❤" : "In Movieverse ❤") : full ? "Add it to Our Movieverse ❤" : "Add to Movieverse ❤"}
      </button>
      <MovieverseModal item={item} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
