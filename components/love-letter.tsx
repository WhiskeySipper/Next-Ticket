"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RoomIdentity } from "./identity";

/** Closed once, so the letter greets her once per visit. */
const SEEN_KEY = "next-ticket.love-letter.v1";
const LINE = "Are you a movie? Because I could watch you for three hours and still ask for a sequel.";

type Stage = 0 | 1 | 2;

function Heart({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

function Envelope() {
  return (
    <>
      <span className="love-envelope-back" />
      <span className="love-envelope-front">
        <span className="love-envelope-address">For Matildaa</span>
      </span>
      <span className="love-envelope-flap" />
      <span className="love-envelope-seal">
        <Heart className="h-5 w-5" />
      </span>
    </>
  );
}

/**
 * A sealed envelope for Matildaa. It opens to a pickup line, then to
 * "I love you — Whiskeyy". It shows once per browser session.
 */
export function LoveLetter({ who }: { who: RoomIdentity["who"] }) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [stage, setStage] = useState<Stage>(0);
  const openButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || who !== "Matildaa") return;
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {
      /* storage blocked — greet her anyway */
    }
    if (!seen) setOpen(true);
  }, [mounted, who]);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* nothing to remember */
    }
    setClosing(true);
    window.setTimeout(() => setOpen(false), 220);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => openButtonRef.current?.focus(), 80);
    return () => {
      window.removeEventListener("keydown", onKey);
      // Unlock like the other overlays do; a saved value can be a stale
      // "hidden" from the intro screen and leave the page stuck.
      document.body.style.overflow = "";
      window.clearTimeout(focusTimer);
    };
  }, [open, dismiss]);

  if (!mounted || !open) return null;

  return (
    <div
      className={`love-overlay ${closing ? "love-overlay--out" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="A letter for Matildaa from Whiskeyy"
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-[3px]" onClick={dismiss} aria-hidden />

      <button
        type="button"
        onClick={dismiss}
        aria-label="Close the letter"
        className="absolute right-4 z-20 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-black/55 text-white/80 transition hover:border-accent/60 hover:text-accent-2"
        style={{ top: "calc(1rem + env(safe-area-inset-top))" }}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div className="relative flex min-h-[440px] w-full max-w-[340px] items-center justify-center">
        <div
          className={`love-stage absolute inset-0 flex flex-col items-center justify-center gap-6 ${
            stage > 0 ? "love-stage--out" : ""
          }`}
        >
          {stage === 0 ? (
            <button
              ref={openButtonRef}
              type="button"
              onClick={() => setStage(1)}
              className="love-envelope"
              aria-label="Open the letter"
            >
              <Envelope />
            </button>
          ) : (
            <div aria-hidden className="love-envelope love-envelope--open">
              <Envelope />
            </div>
          )}
          {stage === 0 && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent-2/80">
              Tap the envelope to open
            </p>
          )}
        </div>

        {stage > 0 && (
          <div className="love-letter-card relative z-10">
            <div className="love-letter-paper">
              {stage === 1 ? (
                <div key="line" className="anim-fade-up">
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.28em] text-[#9a6a34]">
                    A note for Matildaa
                  </p>
                  <Heart className="mx-auto mt-3 h-4 w-4 text-[#b3261e]" />
                  <p className="mt-4 font-[family-name:var(--font-display)] text-[clamp(19px,5.2vw,23px)] italic leading-[1.32] text-[#332416]">
                    &ldquo;{LINE}&rdquo;
                  </p>
                  <p className="mt-3 font-[family-name:var(--font-display)] text-[13px] italic text-[#7a5630]">
                    — from Whiskeyy
                  </p>
                  <button
                    type="button"
                    onClick={() => setStage(2)}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#171006] shadow-[0_14px_34px_-18px_rgba(120,74,20,0.9)] transition hover:bg-accent-2"
                  >
                    Wait, there&apos;s more <Heart className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div key="love" className="anim-fade-up">
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.28em] text-[#9a6a34]">
                    And one more thing
                  </p>
                  <p className="mt-3 font-[family-name:var(--font-display)] text-[13px] italic leading-relaxed text-[#7a5630]">
                    &ldquo;{LINE}&rdquo;
                  </p>
                  <p className="mt-3 flex items-center justify-center gap-2 font-[family-name:var(--font-display)] text-[clamp(30px,8.5vw,38px)] italic leading-none text-[#a92a20]">
                    I love you <Heart className="h-6 w-6" />
                  </p>
                  <p className="mt-4 font-[family-name:var(--font-display)] text-[15px] italic text-[#332416]">
                    — Whiskeyy
                  </p>
                  <button
                    type="button"
                    onClick={dismiss}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#171006] shadow-[0_14px_34px_-18px_rgba(120,74,20,0.9)] transition hover:bg-accent-2"
                  >
                    Close the letter
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
