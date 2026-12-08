export const BRAND = {
  name: "NEXT TICKET",
  tagline: "Your next story starts here.",
  secondary: "Two Tickets. Infinite Stories.",
  support:
    "Find your next obsession. Discover movies, explore hidden gems, and let us pick your next favourite.",
  movieverseUrl: process.env.NEXT_PUBLIC_MOVIEVERSE_URL || "https://our-movieverse.vercel.app/add",
};

export type NavItem = { label: string; href: string; note?: string };

export const PLATFORMS_NAV: NavItem = {
  label: "Platforms",
  href: "/platforms",
  note: "Channels & apps",
};

export const PRIMARY_NAV: NavItem[] = [
  { label: "Discover", href: "/", note: "Tonight's front row" },
  { label: "Movies", href: "/movies", note: "Everything on the big screen" },
  { label: "TV Shows", href: "/tv", note: "Binge something great" },
  { label: "Anime", href: "/anime", note: "Hand-drawn worlds" },
  PLATFORMS_NAV,
];

export const WORLD_MOVIES_NAV: NavItem = {
  label: "Movie Globe",
  href: "/world-movies",
  note: "Cinema on a globe",
};

export const DISCOVER_NAV: NavItem[] = [
  { label: "Movies Like", href: "/movies-like", note: "Because you loved that one" },
  { label: "Movie Map", href: "/movie-map", note: "Follow the connections" },
  { label: "Pick For Me", href: "/pick", note: "Let the booth decide" },
  WORLD_MOVIES_NAV,
];

export const PERSONAL_NAV: NavItem[] = [
  { label: "Blend", href: "/blend", note: "Two ticket-holders, one pick" },
  { label: "Profile", href: "/profile", note: "Your ticket stubs" },
];

export const MOODS = [
  "Happy",
  "Sad",
  "Romantic",
  "Funny",
  "Emotional",
  "Exciting",
  "Mysterious",
  "Dark",
  "Mind-blowing",
  "Comfort",
  "Adventure",
  "Scary",
] as const;

export const Q_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Romance",
  "Thriller",
  "Horror",
  "Mystery",
  "Science Fiction",
  "Fantasy",
  "Animation",
  "Documentary",
  "Crime",
  "Historical",
] as const;

export const STORY_STYLES = [
  "Plot twists",
  "Mind-bending",
  "Slow burn",
  "Emotional",
  "Feel-good",
  "Underrated",
  "Based on true events",
  "Epic storytelling",
  "Short and entertaining",
] as const;

export const PERIODS = ["Any year", "2020s", "2010s", "2000s", "1990s", "Classics"] as const;
export const RUNTIMES = ["Under 90 minutes", "90–120 minutes", "2–3 hours", "Any runtime"] as const;
export const RATING_PREFS = ["Highly rated", "Above average", "Hidden gems", "Any rating"] as const;
export const LANGUAGES = [
  "English",
  "Malayalam",
  "Hindi",
  "Tamil",
  "Telugu",
  "Korean",
  "Japanese",
  "Spanish",
  "Any language",
] as const;
export const PLATFORMS = [
  "Netflix",
  "Amazon Prime Video",
  "JioHotstar",
  "SonyLIV",
  "ZEE5",
  "Apple TV+",
  "Any platform",
] as const;
export const AUDIENCES = ["Just Me", "Couple", "Friends", "Family"] as const;
export const KINDS = ["Movie", "TV Show", "Anime", "Anything"] as const;
