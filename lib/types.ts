export type MediaType = "movie" | "tv";

/** A card-sized title. `poster`/`backdrop` are absolute URLs when live data is on. */
export type TitleLite = {
  id: number;
  type: MediaType;
  title: string;
  year: string | null;
  poster: string | null;
  backdrop: string | null;
  overview: string;
  /** TMDB user score /10 — never presented as an IMDb score. */
  vote: number | null;
  /** ISO release (or first-air) date from the provider, when it has one. */
  releaseDate?: string | null;
  votes: number;
  genres: string[];
  popularity: number;
  originalLanguage?: string | null;
};

export type RatingSlot = {
  score: number | null;
  votes?: string | number | null;
};

export type Ratings = {
  imdb: RatingSlot;
  rtCritics: RatingSlot;
  rtAudience: RatingSlot;
  metacritic: RatingSlot;
  tmdb: RatingSlot;
  /** Which licensed provider supplied the third-party scores, if any. */
  source: string | null;
};

export type CastMember = { name: string; character: string | null; profile: string | null };

export type WatchProvider = {
  name: string;
  logo: string | null;
  kind: "stream" | "rent" | "buy" | "ads" | "free";
  link: string | null;
};

export type TitleDetail = TitleLite & {
  tagline: string | null;
  runtime: number | null;
  seasons: number | null;
  episodes: number | null;
  director: string | null;
  creators: string[];
  cast: CastMember[];
  originalLanguage: string | null;
  certification: string | null;
  releaseDate: string | null;
  status: string | null;
  trailer: { key: string; name: string; site: string } | null;
  providers: WatchProvider[];
  providerRegion: string | null;
  ratings: Ratings;
  keywords: string[];
  recommendations: TitleLite[];
  similar: TitleLite[];
  imdbId: string | null;
  /** Studios behind the film, with their transparent logo art when available. */
  productionCompanies?: { name: string; logo: string | null }[];
  /** Transparent title-logo artwork from the metadata provider, when it has one. */
  logo?: string | null;
  awards: string[];
};

export type Section = {
  id: string;
  title: string;
  blurb: string;
  items: TitleLite[];
  href: string;
};

export type Person = {
  id: number;
  name: string;
  role: string;
  profile: string | null;
};

export type SearchResult = {
  items: TitleLite[];
  people: Person[];
  configured: boolean;
};

export type SimilarItem = TitleLite & { why: string[]; score: number };

/** A map node, carrying the reason it belongs to its group. */
export type MapItem = TitleLite & { why?: string[] };

export type MapGroup = {
  id: string;
  label: string;
  hint: string;
  items: MapItem[];
};

export type BuilderAnswers = {
  who: string;
  kind: string;
  mood: string;
  genre: string;
  story: string;
  period: string;
  runtime: string;
  rating: string;
  language: string;
  platform: string;
  excludeWatched: boolean;
  excludeWatchlist: boolean;
  awardWinning: boolean;
  exclude: number[];
  seed?: number;
};

export type PickResult = {
  items: TitleLite[];
  reasons: string[];
  relays: string[][];
  configured: boolean;
  relaxed: string[];
};
