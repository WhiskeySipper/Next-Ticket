"use client";

import { useEffect, useMemo, useState } from "react";

/** Phones get fewer flakes: 34 moving layers cost a small screen real frames. */
const FLAKES = 34;
const FLAKES_PHONE = 18;

export function ChristmasDecor() {
  const isDecember = new Date().getMonth() === 11;
  const [count, setCount] = useState(FLAKES);

  useEffect(() => {
    if (!isDecember) return;
    document.body.dataset.christmas = "true";
    return () => {
      delete document.body.dataset.christmas;
    };
  }, [isDecember]);

  // Set after mount, so the server and the first paint agree.
  useEffect(() => {
    if (!isDecember) return;
    const small = window.matchMedia("(max-width: 640px)");
    const sync = () => setCount(small.matches ? FLAKES_PHONE : FLAKES);
    sync();
    small.addEventListener("change", sync);
    return () => small.removeEventListener("change", sync);
  }, [isDecember]);

  const flakes = useMemo(() => {
    if (!isDecember) return [];
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280;
      const r = (n: number) => ((seed * (n + 1)) % 1000) / 1000;
      return {
        left: `${r(1) * 100}%`,
        size: 2.5 + r(2) * 3.5,
        duration: 9 + r(3) * 8,
        delay: -r(4) * 12,
        drift: -16 + r(5) * 32,
        opacity: 0.4 + r(6) * 0.4,
      };
    });
  }, [isDecember, count]);

  if (!isDecember) return null;

  return (
    <div
      aria-hidden
      className="christmas-snow pointer-events-none fixed inset-0 overflow-hidden"
      style={{ zIndex: 50, opacity: 0.5 }}
    >
      {flakes.map((f, i) => (
        <span
          key={i}
          className="christmas-flake absolute top-0 rounded-full bg-white"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            ["--drift" as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}