/** Streaming services shown on /platforms, with the TMDB provider each maps to. */
export type PlatformDef = {
  slug: string;
  name: string;
  /** TMDB provider names we accept, newest naming first. */
  aliases: string[];
  /** Fallback TMDB provider id when the name has changed. */
  providerId: number;
};

export type PlatformCard = {
  slug: string;
  name: string;
  logo: string | null;
  providerId: number;
};

/** Availability is read from TMDB's US catalogue, like the reference board. */
export const PLATFORM_REGION = "US";
export const PLATFORM_REGION_LABEL = "the US";

export const PLATFORMS: PlatformDef[] = [
  { slug: "netflix", name: "Netflix", aliases: ["Netflix"], providerId: 8 },
  { slug: "prime-video", name: "Amazon Prime Video", aliases: ["Amazon Prime Video", "Prime Video"], providerId: 9 },
  { slug: "disney-plus", name: "Disney Plus", aliases: ["Disney Plus", "Disney+"], providerId: 337 },
  { slug: "apple-tv-plus", name: "Apple TV+", aliases: ["Apple TV+", "Apple TV Plus"], providerId: 350 },
  { slug: "hulu", name: "Hulu", aliases: ["Hulu"], providerId: 15 },
  { slug: "hbo-max", name: "HBO Max", aliases: ["HBO Max", "Max"], providerId: 1899 },
  { slug: "paramount-plus", name: "Paramount Plus", aliases: ["Paramount Plus", "Paramount+"], providerId: 531 },
  { slug: "peacock", name: "Peacock Premium", aliases: ["Peacock Premium", "Peacock"], providerId: 386 },
  { slug: "crunchyroll", name: "Crunchyroll", aliases: ["Crunchyroll"], providerId: 283 },
  { slug: "starz", name: "Starz", aliases: ["Starz"], providerId: 43 },
];

export const platformBySlug = (slug: string): PlatformDef | null =>
  PLATFORMS.find((p) => p.slug === slug) ?? null;
