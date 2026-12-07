import type { Ratings } from "@/lib/types";

type Card = {
  id: string;
  label: string;
  sub: string;
  value: number | null;
  suffix: string;
  accent: string;
  note?: string | null;
};

export function RatingCards({ ratings, configured }: { ratings: Ratings; configured: boolean }) {
  const cards: Card[] = [
    {
      id: "imdb",
      label: "IMDb",
      sub: "User rating",
      value: ratings.imdb.score,
      suffix: "/10",
      accent: "#f5c518",
      note: ratings.imdb.votes ? `${ratings.imdb.votes} votes` : null,
    },
    {
      id: "metacritic",
      label: "Metacritic",
      sub: "Metascore",
      value: ratings.metacritic.score,
      suffix: "/100",
      accent: "#9ccb3b",
    },
    {
      id: "tmdb",
      label: "TMDB",
      sub: "User score",
      value: ratings.tmdb.score,
      suffix: "/10",
      accent: "#01b4e4",
      note: ratings.tmdb.votes ? `${ratings.tmdb.votes.toLocaleString()} votes` : null,
    },
  ];

  const sourced = [
    ratings.imdb.score !== null ? "IMDb" : null,
    ratings.metacritic.score !== null ? "Metacritic" : null,
  ].filter((v): v is string => Boolean(v));
  const missing = [
    ratings.imdb.score === null ? "IMDb" : null,
    ratings.metacritic.score === null ? "Metacritic" : null,
  ].filter((v): v is string => Boolean(v));
  const sourceNote = ratings.source
    ? `${sourced.join(", ")} ${sourced.length === 1 ? "is" : "are"} supplied by ${ratings.source}.${
        missing.length ? ` ${missing.join(" and ")} ${missing.length === 1 ? "is" : "are"} not returned by this provider, so those cards stay Not available.` : ""
      } Sources are never blended into a single number.`
    : configured
      ? "No licensed rating provider is configured, so third-party scores show as Not available. Set OMDB_API_KEY to populate them — no score is ever estimated."
      : "No licensed rating provider is configured in this build, so third-party scores show as Not available. Nothing here is estimated or invented.";

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((c) => {
          const available = c.value !== null && Number.isFinite(c.value);
          return (
            <div
              key={c.id}
              className="relative overflow-hidden rounded-2xl border border-white/8 bg-[#141312] px-4 py-3.5"
            >
              <span className="absolute inset-x-0 top-0 h-[2px]" style={{ background: c.accent, opacity: available ? 0.9 : 0.25 }} />
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: c.accent }} />
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">{c.label}</p>
              </div>
              <p className="mt-1 text-[11px] text-white/35">{c.sub}</p>
              {available ? (
                <p className="mt-2 flex items-baseline gap-0.5">
                  <span className="font-[family-name:var(--font-display)] text-2xl leading-none text-white">
                    {c.value!.toFixed(c.suffix === "/10" ? 1 : 0)}
                  </span>
                  <span className="text-[11px] text-white/40">{c.suffix}</span>
                </p>
              ) : (
                <p className="mt-2 text-sm font-medium text-white/35">Not available</p>
              )}
              {c.note && available && <p className="mt-1 text-[10px] text-white/25">{c.note}</p>}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-white/30">{sourceNote}</p>
    </div>
  );
}
