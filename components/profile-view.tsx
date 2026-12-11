"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import { IconCheck, IconExternal, IconEye, IconHeart, IconTicket, IconTicketStar } from "./icons";
import { PageHeader } from "./ui";
import { Poster } from "./poster";
import { useStore } from "./store";
import { useToast } from "./store";
import { useIdentity } from "./identity";

export function ProfileView() {
  const { state, ready, reset, restore } = useStore();
  const { identity, leave } = useIdentity();
  const { push } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const who = identity?.who ?? "Guest";
  const initial = who === "Guest" ? "G" : who.charAt(0);
  const [status, setStatus] = useState<{ configured: boolean; ratingsLive: boolean } | null>(null);

  const makePayload = () => ({ version: 1, who, state, exportedAt: new Date().toISOString() });

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(makePayload(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `next-ticket-backup-${who.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    push("Backup downloaded", "Keep the file safe. Import it on any device.", "success");
  };

  const importBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const next = parsed && typeof parsed === "object" ? parsed.state ?? parsed : null;
        if (!next || typeof next !== "object") throw new Error("bad");
        if (!window.confirm("Replace your current shelf with this backup?")) return;
        restore(next);
        push("Backup restored", "Your shelf is updated on this device.", "success");
      } catch {
        push("Could not read backup", "The file is not a valid NEXT TICKET backup.", "error");
      }
    };
    reader.readAsText(file);
  };

  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(makePayload()));
      push("Backup copied", "Paste it on your other device.", "success");
    } catch {
      push("Could not copy", "Try downloading the backup file instead.", "error");
    }
  };

  const pasteBackup = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsed = JSON.parse(text);
      const next = parsed && typeof parsed === "object" ? parsed.state ?? parsed : null;
      if (!next || typeof next !== "object") throw new Error("bad");
      if (!window.confirm("Replace your current shelf with the pasted backup?")) return;
      restore(next);
      push("Backup restored", "Your shelf is updated on this device.", "success");
    } catch {
      push("Could not read clipboard", "Copy a valid backup first.", "error");
    }
  };

  useEffect(() => {
    fetch("/api/rows")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) setStatus({ configured: json.configured, ratingsLive: json.ratingsLive });
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent to-[#a2610f] text-[17px] font-bold text-[#171006]">
            {initial}
          </span>
          <PageHeader
            icon={<IconTicket width={13} height={13} />}
            eyebrow={identity?.guest ? "Guest ticket" : "Ticket holder"}
            title={who === "Guest" ? "Your lobby, guest" : `Your lobby, ${who}`}
            blurb="Your shelf is yours alone — marks and viewing history stay on this device, separate for each name at this door."
          />
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <a
            href={BRAND.movieverseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#171006] transition hover:bg-accent-2 sm:col-span-1"
          >
            <IconExternal width={13} height={13} /> Open Movieverse
          </a>
          <button
            type="button"
            onClick={leave}
            className="rounded-lg border border-white/10 px-4 py-2.5 text-[12px] text-white/70 transition hover:border-accent/40 hover:text-accent"
          >
            Leave the room
          </button>
          <Link
            href="/blend"
            className="rounded-lg border border-white/10 px-4 py-2.5 text-center text-[12px] text-white/70 transition hover:border-accent/40 hover:text-accent"
          >
            Blend
          </Link>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Liked titles", value: ready ? state.likes.length : "–", icon: IconHeart },
          { label: "In Our Movieverse", value: ready ? state.verse.length : "–", icon: IconTicketStar },
          { label: "Recently viewed", value: ready ? state.recent.length : "–", icon: IconEye },
          { label: "Recent searches", value: ready ? state.searches.length : "–", icon: IconTicket },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-white/[0.07] bg-[#121110] p-4">
            <s.icon width={16} height={16} className="text-accent/80" />
            <p className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-white">{s.value}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/35">{s.label}</p>
          </div>
        ))}
      </div>

      {/* The Discover rail links here, so the hearts have a home of their own. */}
      <div id="likes" className="mt-4 scroll-mt-24 rounded-2xl border border-white/[0.07] bg-[#121110] p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Liked titles</h2>
          <span className="text-[10px] text-white/25">
            {state.likes.length} heart{state.likes.length === 1 ? "" : "s"} · {who === "Guest" ? "guest" : who}
          </span>
        </div>

        {state.likes.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-white/10 p-5 text-center text-[12px] text-white/35">
            No hearts yet — open any title and tap the heart. Your likes build the Recommended rail in Discover.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-6">
            {state.likes.map((l) => (
              <Link key={l.key} href={`/title/${l.type}/${l.id}`} prefetch={false} className="group block">
                <div className="poster-tile relative aspect-[2/3] overflow-hidden rounded-lg border border-white/10">
                  <Poster
                    className="poster-art"
                    item={{
                      id: l.id,
                      type: l.type,
                      title: l.title,
                      year: l.year,
                      poster: l.poster,
                      backdrop: null,
                      overview: "",
                      vote: l.vote,
                      votes: 0,
                      genres: l.genres,
                      popularity: 0,
                    }}
                    compact
                    sizes="(max-width: 640px) 30vw, 200px"
                  />
                  <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-rose-500/85 text-white">
                    <IconHeart width={10} height={10} fill="currentColor" />
                  </span>
                </div>
                <p className="mt-1.5 truncate text-[11px] text-white/60 transition group-hover:text-white">{l.title}</p>
                <p className="truncate text-[10px] text-white/30">
                  {l.year ?? "—"}
                  {l.genres[0] ? ` · ${l.genres[0]}` : ""}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#121110] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Recently viewed</h2>
            <span className="text-[10px] text-white/25">{state.recent.length} / 12</span>
          </div>
          {state.recent.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-white/10 p-5 text-center text-[12px] text-white/35">
              Nothing viewed yet — open a title and it lands here, powering your “Because you watched” rail.
            </p>
          ) : (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {state.recent.map((r) => (
                <Link key={r.key} href={`/title/${r.type}/${r.id}`} prefetch={false} className="w-[92px] shrink-0">
                  <div className="poster-tile aspect-[2/3] overflow-hidden rounded-lg border border-white/10">
                    <Poster
                      className="poster-art"
                      item={{
                        id: r.id,
                        type: r.type,
                        title: r.title,
                        year: r.year,
                        poster: r.poster,
                        backdrop: null,
                        overview: "",
                        vote: null,
                        votes: 0,
                        genres: [],
                        popularity: 0,
                      }}
                      compact
                      sizes="92px"
                    />
                  </div>
                  <p className="mt-1.5 truncate text-[11px] text-white/60">{r.title}</p>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-6 border-t border-white/8 pt-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Marked for Movieverse</h2>
              <a href={BRAND.movieverseUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-accent hover:text-accent-2">
                Add more
              </a>
            </div>
            {state.verse.length === 0 ? (
              <p className="mt-3 text-[12px] text-white/35">
                Nothing marked yet — every title page has an “Add it to Our Movieverse” bar that copies the details for you.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {state.verse.map((v) => (
                  <Link
                    key={v.key}
                    href={`/title/${v.type}/${v.id}`}
                    prefetch={false}
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 py-1 pl-1 pr-3 text-[11px] text-white/70 transition hover:border-accent/40 hover:text-white"
                  >
                    <span className="h-6 w-6 overflow-hidden rounded-full">
                      <Poster item={{ ...v, backdrop: null, genres: [], popularity: 0, votes: 0 }} compact sizes="24px" />
                    </span>
                    {v.title}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-white/[0.07] bg-[#121110] p-5">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Data sources</h2>
            <ul className="mt-3 space-y-2.5 text-[12px]">
              <li className="flex items-center justify-between gap-2">
                <span className="text-white/50">Metadata &amp; artwork</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${status?.configured ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-white/50"}`}>
                  {status?.configured ? <IconCheck width={10} height={10} /> : null}
                  {status === null ? "checking…" : status.configured ? "TMDB connected" : "sample mode"}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span className="text-white/50">IMDb / RT / Metacritic</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${status?.ratingsLive ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-white/50"}`}>
                  {status?.ratingsLive ? <IconCheck width={10} height={10} /> : null}
                  {status === null ? "checking…" : status.ratingsLive ? "OMDb connected" : "not configured"}
                </span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span className="text-white/50">Streaming availability</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/50">region-aware</span>
              </li>
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-white/30">
              Set <code className="font-mono text-accent/70">TMDB_API_KEY</code> and{" "}
              <code className="font-mono text-accent/70">OMDB_API_KEY</code> in <code className="font-mono">.env.local</code>. Missing
              scores display as “Not available” — never estimated.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.03] p-5">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300/80">Our Movieverse</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-white/55">
              {state.verse.length} title{state.verse.length === 1 ? "" : "s"} marked for your shared collection. The add page is
              passcode-protected, so NEXT TICKET copies the details for you instead of pretending to auto-import.
            </p>
            <a
              href={BRAND.movieverseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-2 text-[11px] text-emerald-200"
            >
              <IconExternal width={12} height={12} /> Open add page
            </a>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#121110] p-5">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Backup &amp; sync</h2>
            <p className="mt-2 text-[11px] leading-relaxed text-white/35">
              Export your shelf to a file or the clipboard, then import it on another device. Nothing is uploaded.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={exportBackup}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/75 transition hover:border-accent/40 hover:text-accent"
              >
                Download backup
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/75 transition hover:border-accent/40 hover:text-accent"
              >
                Import from file
              </button>
              <button
                type="button"
                onClick={copyBackup}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/75 transition hover:border-accent/40 hover:text-accent"
              >
                Copy to clipboard
              </button>
              <button
                type="button"
                onClick={pasteBackup}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/75 transition hover:border-accent/40 hover:text-accent"
              >
                Paste from clipboard
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importBackup(f);
                e.target.value = "";
              }}
            />
            <p className="mt-3 text-[11px] leading-relaxed text-white/30">
              Tip: store the file in iCloud or Drive to sync across devices.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#121110] p-5">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Local data</h2>
            <p className="mt-2 text-[11px] leading-relaxed text-white/35">
              Your Movieverse marks, viewing history and searches live in this browser&apos;s local storage. Nothing is uploaded.
            </p>
            <button
              onClick={() => {
                if (window.confirm("Clear your Movieverse marks, viewing history and searches from this browser?")) reset();
              }}
              className="mt-3 rounded-lg border border-red-400/25 px-3 py-2 text-[11px] text-red-300/80 transition hover:bg-red-400/10"
            >
              Clear local data
            </button>
          </div>
        </div>
      </div>

      <p className="mt-8 text-center text-[10px] text-white/20">
        NEXT TICKET · Admit two · Your next story starts here.
      </p>
    </div>
  );
}
