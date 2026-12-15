"use client";

import { useRef } from "react";
import { useYouTubeAutoplay } from "@/components/yt-background";

/**
 * Plays a trailer on the screen inside the lobby's cinema art. The picture is
 * placed with the same fit the art uses (`object-cover` at 58% 48%), so it lands
 * on the screen at any window size without measuring; it is cropped, not squeezed.
 *
 * The two heads from the art are drawn again above the picture, so the couple
 * still sits in front of the screen.
 */
export function HeroScreenTrailer({ videoId, title }: { videoId: string; title: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  useYouTubeAutoplay(frameRef, videoId);

  return (
    <div className="trailer-cover pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <div className="trailer-art">
        <div className="trailer-screen">
          <iframe
            ref={frameRef}
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=0&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture"
          />
        </div>
      </div>

      {/* The heads, over the picture: the same shapes and colours as the art. */}
      <div className="trailer-art">
        <svg viewBox="0 0 1392 752" aria-hidden className="absolute inset-0 h-full w-full">
          <g>
            <ellipse cx="820" cy="472" rx="36" ry="42" fill="#24140d" />
            <circle cx="792" cy="438" r="19" fill="#24140d" />
            <path d="M796 440c20-12 44-4 52 14" stroke="#5b3a22" strokeOpacity="0.55" strokeWidth="4" fill="none" />
            <path d="M790 424c12-8 28-4 36 8" stroke="#e0a45c" strokeOpacity="0.45" strokeWidth="2" fill="none" />
          </g>
          <g>
            <ellipse cx="950" cy="462" rx="36" ry="41" fill="#1a110c" />
            <path d="M916 438c12-18 50-18 64 2 4 6 6 14 6 22-14-12-56-12-72-2z" fill="#120c08" />
            <ellipse cx="918" cy="470" rx="6" ry="9" fill="#a96d4b" />
            <path d="M930 428c12-8 28-4 36 8" stroke="#e0a45c" strokeOpacity="0.45" strokeWidth="2" fill="none" />
          </g>
        </svg>
      </div>
    </div>
  );
}
