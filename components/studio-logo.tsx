"use client";

/**
 * Studio logos from TMDB are transparent PNGs whose wordmarks are often pure
 * black, which disappears on our dark chrome. This filter keeps only the
 * near-black ink and paints it white, so coloured marks (a red Marvel box, a
 * blue studio badge) keep their own colours and only the black type is lifted.
 *
 * It runs as a second copy of the same image drawn on top of the original, so
 * anything the filter leaves transparent still shows the untouched logo.
 */
const FILTER_ID = "studio-whiten";

export function StudioWhitenFilter() {
  return (
    <svg aria-hidden focusable="false" className="pointer-events-none absolute h-0 w-0 overflow-hidden">
      <filter id={FILTER_ID} colorInterpolationFilters="sRGB">
        {/* alpha = how far the pixel sits below mid-black, clamped to 0..1 */}
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="0 0 0 0 0
                  0 0 0 0 0
                  0 0 0 0 0
                  -1.9 -6.4 -0.65 0 1.45"
          result="ink"
        />
        {/* ...but only where the logo actually has pixels, not its transparent padding */}
        <feComposite in="ink" in2="SourceAlpha" operator="in" result="inked" />
        <feFlood floodColor="#ffffff" />
        <feComposite in2="inked" operator="in" />
      </filter>
    </svg>
  );
}

export function StudioLogo({
  src,
  name,
  className,
}: {
  src: string;
  name: string;
  className: string;
}) {
  return (
    <span className="relative inline-flex shrink-0 items-center">
      <img src={src} alt={name} title={name} loading="lazy" className={className} />
      <img
        src={src}
        alt=""
        aria-hidden
        title=""
        className={`pointer-events-none absolute inset-0 ${className}`}
        style={{ filter: `url(#${FILTER_ID})` }}
      />
    </span>
  );
}
