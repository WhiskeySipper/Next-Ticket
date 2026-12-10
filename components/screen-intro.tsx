"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** How long the art stays, so its move is always seen. */
const MIN_MS = 1500;
/** Never hold the page longer than this, even if the shelf is slow. */
const MAX_MS = 6000;
/** Length of the exit, matched by the CSS. */
const OUT_MS = 520;

const INK = "#191410";

/**
 * Set just before the Discover tab is opened, so the lobby can show the
 * magnifier there and the ticket on a plain visit. Cleared as it is read.
 */
export const INTRO_ART_KEY = "next-ticket.intro-art.v1";

type Art = "clapper" | "camera" | "globe" | "platforms" | "discover" | "anime" | "ticket";

/**
 * A short intro over a lobby shelf while it loads behind: a clapperboard for
 * films, a film camera for shows. It lifts once the shelf is ready (or after
 * six seconds), so the page underneath is already loaded when it clears.
 */
export function ScreenIntro({
  ready,
  label,
  art = "clapper",
  holdMs = MIN_MS,
  onDone,
}: {
  ready: boolean;
  label: string;
  art?: Art;
  /** How long to hold before closing. */
  holdMs?: number;
  /** Called once the overlay has left. */
  onDone?: () => void;
}) {
  const [done, setDone] = useState(false);
  const [closing, setClosing] = useState(false);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const start = useRef(0);
  const doneCb = useRef(onDone);
  doneCb.current = onDone;

  useEffect(() => {
    // A portal on the body, so a card's transform cannot trap the overlay.
    setHost(document.body);
    start.current = performance.now();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setClosing(true), MAX_MS);
    return () => clearTimeout(t);
  }, [ready]);

  useEffect(() => {
    if (!ready || closing) return;
    const wait = Math.max(0, holdMs - (performance.now() - start.current));
    const t = setTimeout(() => setClosing(true), wait);
    return () => clearTimeout(t);
  }, [ready, closing, holdMs]);

  useEffect(() => {
    if (!closing) return;
    // Let the page scroll again as the art lifts.
    document.body.style.overflow = "";
    const t = setTimeout(() => setDone(true), OUT_MS);
    return () => clearTimeout(t);
  }, [closing]);

  useEffect(() => {
    if (done) doneCb.current?.();
  }, [done]);

  if (done || !host) return null;

  return createPortal(
    <div
      className={`intro-screen fixed inset-0 z-[180] grid place-items-center bg-[#0d0b09] ${closing ? "intro-screen--out" : ""}`}
      role="status"
      aria-label={`Opening ${label}`}
    >
      <div className="intro-glow pointer-events-none absolute inset-0" />

      <div className="relative flex flex-col items-center">
        <div className="intro-disc" />

        {/* Square art, sized by the shortest of the height, a cap, and the width,
            so it keeps its margin on a narrow phone. */}
        <svg viewBox="0 0 200 200" className="intro-art relative aspect-square h-auto w-[min(46vh,320px,70vw)]" aria-hidden>
          <defs>
            <linearGradient id="introCream" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fdf1cf" />
              <stop offset="100%" stopColor="#f0d9a4" />
            </linearGradient>
          </defs>

          {art === "clapper" ? (
            <ClapperBoard />
          ) : art === "camera" ? (
            <FilmCamera />
          ) : art === "globe" ? (
            <Globe />
          ) : art === "platforms" ? (
            <PlatformTiles />
          ) : art === "discover" ? (
            <Magnifier />
          ) : art === "ticket" ? (
            <TicketArt />
          ) : (
            <AnimeMascot />
          )}
        </svg>

        <p className="intro-word mt-7 max-w-[calc(100vw-2rem)] px-2 text-center font-[family-name:var(--font-display)] text-[clamp(20px,4vw,34px)] uppercase leading-none tracking-[0.28em] text-[#fdf1cf] sm:tracking-[0.34em]">
          {label}
        </p>
        <span className="intro-rule mt-4 block h-px w-[min(10rem,35vw)] bg-gradient-to-r from-transparent via-accent to-transparent" />
      </div>

      <span className="intro-flash pointer-events-none absolute inset-0" />
    </div>,
    host,
  );
}

function ClapperBoard() {
  return (
    <>
      {/* the board body */}
      <rect x="46" y="94" width="108" height="62" rx="6" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
      <rect x="62" y="124" width="66" height="7" rx="3.5" fill={INK} />
      <rect x="62" y="138" width="46" height="6" rx="3" fill={INK} />

      {/* the hinged top stick, which claps shut */}
      <g className="intro-stick">
        <rect x="40" y="66" width="112" height="24" rx="5" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
        <path d="M64 70 L52 86" stroke={INK} strokeWidth="6" />
        <path d="M92 70 L80 86" stroke={INK} strokeWidth="6" />
        <path d="M120 70 L108 86" stroke={INK} strokeWidth="6" />
      </g>

      {/* the hinge */}
      <circle cx="50" cy="92" r="4.5" fill={INK} />
    </>
  );
}

/**
 * For a page whose data already arrived with the HTML: hold the intro until the
 * page has finished loading, so the first sight of it is complete.
 */
export function PageIntro({ label, art }: { label: string; art?: Art }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const open = () => setReady(true);
    if (document.readyState === "complete") {
      open();
      return;
    }
    window.addEventListener("load", open);
    // A slow picture must not hold the screen.
    const t = setTimeout(open, 2500);
    return () => {
      window.removeEventListener("load", open);
      clearTimeout(t);
    };
  }, []);

  return <ScreenIntro ready={ready} label={label} art={art} />;
}

/**
 * A cheerful mascot for the anime shelf: it grins and waves at you. Drawn in
 * ink and cream like the other art, not a copy of any studio's character.
 */
function AnimeMascot() {
  return (
    <>
      {/* body and the free mitt */}
      <rect x="56" y="112" width="80" height="54" rx="26" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
      <path d="M72 131 H120" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="96" cy="139" r="6.5" fill={INK} />
      <circle cx="50" cy="146" r="12" fill="url(#introCream)" stroke={INK} strokeWidth="6" />

      {/* the waving arm, which turns from the shoulder */}
      <g className="intro-wave" style={{ transformOrigin: "128px 140px" }}>
        <path d="M128 140 Q146 132 152 114" stroke={INK} strokeWidth="14" strokeLinecap="round" fill="none" />
        <circle cx="154" cy="105" r="13" fill="url(#introCream)" stroke={INK} strokeWidth="6" />
      </g>

      {/* the face, which bobs a little as it waves */}
      <g className="intro-face">
        <circle cx="96" cy="80" r="46" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
        <circle cx="82" cy="72" r="9" fill="url(#introCream)" stroke={INK} strokeWidth="5" />
        <circle cx="110" cy="72" r="9" fill="url(#introCream)" stroke={INK} strokeWidth="5" />
        <circle cx="83" cy="73" r="3.5" fill={INK} />
        <circle cx="111" cy="73" r="3.5" fill={INK} />
        <circle cx="96" cy="88" r="5" fill={INK} />
        <path d="M78 99 Q96 115 114 99" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M50 78 L66 80 M48 88 L65 87 M52 98 L67 94" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M142 78 L126 80 M144 88 L127 87 M140 98 L125 94" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>
    </>
  );
}

/** A magnifier with a compass needle, the mark for finding something to watch. */
function Magnifier() {
  const ticks = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return {
      x1: 92 + Math.cos(a) * 52,
      y1: 96 + Math.sin(a) * 52,
      x2: 92 + Math.cos(a) * 59,
      y2: 96 + Math.sin(a) * 59,
    };
  });

  return (
    <>
      <g className="intro-ticks" stroke={INK} strokeWidth="5" strokeLinecap="round">
        {ticks.map((t, i) => (
          <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} />
        ))}
      </g>

      {/* handle first, so the lens sits over its end */}
      <line x1="119" y1="123" x2="146" y2="150" stroke={INK} strokeWidth="16" strokeLinecap="round" />

      <circle cx="92" cy="96" r="42" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
      <circle cx="92" cy="96" r="33" fill="none" stroke={INK} strokeWidth="4" opacity="0.55" />

      {/* the needle swings and settles */}
      <g className="intro-needle" style={{ transformOrigin: "92px 96px" }}>
        <path d="M92 70 L101 96 L83 96 Z" fill={INK} />
        <path d="M92 122 L101 96 L83 96 Z" fill="url(#introCream)" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      </g>
    </>
  );
}

/** Four channel tiles, as on a phone home screen: film services, no colours. */
function PlatformTiles() {
  const tiles: { x: number; y: number; mark: ReactNode }[] = [
    {
      x: 74,
      y: 76,
      mark: (
        <path d="M-9 -12 L-9 12 M-9 -12 L9 12 M9 -12 L9 12" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      ),
    },
    {
      x: 126,
      y: 76,
      mark: (
        <>
          <path d="M-8 -10 L9 -1 L-8 8 Z" fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M-9 7 Q 0 15 9 7" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        </>
      ),
    },
    {
      x: 74,
      y: 128,
      mark: (
        <text
          x="0"
          y="0"
          textAnchor="middle"
          dominantBaseline="central"
          fill={INK}
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          fontSize="24"
          fontWeight="800"
          letterSpacing="-1"
        >
          tv
        </text>
      ),
    },
    {
      x: 126,
      y: 128,
      mark: (
        <>
          <text
            x="-4"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill={INK}
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontSize="24"
            fontWeight="800"
          >
            P
          </text>
          <circle cx="8" cy="-7" r="1.9" fill={INK} />
          <circle cx="8" cy="0" r="1.9" fill={INK} />
          <circle cx="8" cy="7" r="1.9" fill={INK} />
        </>
      ),
    },
  ];

  return (
    <g>
      {tiles.map((tile, i) => (
        <g key={i} transform={`translate(${tile.x} ${tile.y})`}>
          {/* the inner group animates, so the CSS transform never fights the placement */}
          <g className="intro-tile" style={{ animationDelay: `${0.05 + i * 0.1}s` }}>
            <rect x="-23" y="-23" width="46" height="46" rx="12" fill="url(#introCream)" stroke={INK} strokeWidth="6" />
            {tile.mark}
          </g>
        </g>
      ))}
    </g>
  );
}

/** Two tickets, the front one stamped, for a Movieverse add. */
function TicketArt() {
  return (
    <>
      {/* the ticket tucked behind, which slides in first */}
      <g className="intro-ticket-back" style={{ transformOrigin: "107px 74px" }}>
        <rect x="68" y="52" width="78" height="44" rx="7" fill="url(#introCream)" stroke={INK} strokeWidth="6" />
        <path d="M130 52 V96" stroke={INK} strokeWidth="4" strokeDasharray="2 4" />
      </g>

      {/* the front ticket, with its star and tear line */}
      <g className="intro-ticket-front" style={{ transformOrigin: "100px 118px" }}>
        <rect x="50" y="90" width="100" height="56" rx="8" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
        <path d="M124 90 V146" stroke={INK} strokeWidth="4.5" strokeDasharray="2 4" />
        <g className="intro-ticket-star" style={{ transformOrigin: "82px 118px" }}>
          <path
            d="m12 3 2.9 5.9 6.6.9-4.8 4.6 1.2 6.6L12 18l-5.9 3 1.2-6.6L2.5 9.8l6.6-.9L12 3Z"
            transform="translate(82 118) scale(1.15) translate(-12 -12.4)"
            fill="url(#introCream)"
            stroke={INK}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </>
  );
}

/** A globe that turns, with its pin dropping in on the last beat. */
function Globe() {
  return (
    <>
      <defs>
        <clipPath id="introGlobeClip">
          <circle cx="96" cy="102" r="67" />
        </clipPath>
      </defs>

      <g className="intro-globe" style={{ transformOrigin: "96px 102px" }}>
        <circle cx="96" cy="102" r="67" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
        <g clipPath="url(#introGlobeClip)" fill="none" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M114 52 C130 54 143 68 136 81 C129 93 135 104 122 113 C113 120 104 113 95 117 C86 121 80 110 88 101 C95 94 86 86 97 79 C105 73 104 50 114 52 Z" />
          <path d="M58 104 C68 106 72 116 66 124 C60 132 68 138 62 146 C56 154 44 148 46 138 C48 130 40 126 44 118 C48 110 50 104 58 104 Z" />
        </g>
      </g>

      {/* the pin sits outside the turning globe, so it holds still */}
      <g className="intro-pin">
        <path d="M148 58 L142 78" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        <circle cx="150" cy="46" r="11" fill="url(#introCream)" stroke={INK} strokeWidth="6" />
      </g>
      <circle
        className="intro-pulse"
        cx="150"
        cy="46"
        r="15"
        fill="none"
        stroke={INK}
        strokeWidth="3"
        style={{ transformOrigin: "150px 46px" }}
      />
    </>
  );
}

/** The old camera of the reference: two reels, a box body and a cone lens. */
function FilmCamera() {
  return (
    <>
      {/* horns and body */}
      <rect x="140" y="108" width="12" height="20" rx="2" fill="url(#introCream)" stroke={INK} strokeWidth="6" />
      <path d="M152 100 L182 90 L182 146 L152 136 Z" fill="url(#introCream)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <rect x="50" y="88" width="94" height="58" rx="8" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
      <rect x="66" y="108" width="34" height="24" rx="4" fill="url(#introCream)" stroke={INK} strokeWidth="6" />

      {/* the two reels, which turn in opposite ways */}
      <g className="intro-reel" style={{ transformOrigin: "70px 58px" }}>
        <circle cx="70" cy="58" r="26" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
        <circle cx="70" cy="58" r="9" fill="none" stroke={INK} strokeWidth="6" />
        <path d="M70 34 L70 44 M49 69 L59 63 M91 69 L81 63" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      </g>
      <g className="intro-reel intro-reel--rev" style={{ transformOrigin: "128px 58px" }}>
        <circle cx="128" cy="58" r="26" fill="url(#introCream)" stroke={INK} strokeWidth="7" />
        <circle cx="128" cy="58" r="9" fill="none" stroke={INK} strokeWidth="6" />
        <path d="M128 34 L128 44 M107 69 L117 63 M149 69 L139 63" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      </g>
    </>
  );
}
