/**
 * Film countries used by WORLD MOVIES.
 *
 * `code` is the ISO 3166-1 alpha-2 production country that TMDB exposes as
 * `with_origin_country` — never a filming location and never a spoken language.
 * `atlas` is the matching feature name in world-atlas/countries-110m.json, and
 * the lat/lon is the point the globe turns to and hangs posters from.
 */
export type FilmCountry = {
  code: string;
  name: string;
  atlas: string;
  flag: string;
  lat: number;
  lon: number;
  region: string;
  highlights: string;
  languages: { code: string; label: string }[];
};

export const COUNTRIES: FilmCountry[] = [
  {
    code: "US", name: "United States", atlas: "United States of America", flag: "🇺🇸",
    lat: 39.5, lon: -98.5, region: "North America",
    highlights: "The studio system that wrote the grammar of the blockbuster — and the independent wave still arguing with it.",
    languages: [{ code: "en", label: "English" }, { code: "es", label: "Spanish" }],
  },
  {
    code: "CA", name: "Canada", atlas: "Canada", flag: "🇨🇦",
    lat: 56, lon: -106, region: "North America",
    highlights: "A quiet powerhouse: Cronenberg's body horror, Villeneuve before Hollywood, and a deep documentary tradition.",
    languages: [{ code: "en", label: "English" }, { code: "fr", label: "French" }],
  },
  {
    code: "MX", name: "Mexico", atlas: "Mexico", flag: "🇲🇽",
    lat: 23.5, lon: -102, region: "Latin America",
    highlights: "Del Toro, Cuarón and Iñárritu came up together here; the new wave keeps pushing at genre and memory.",
    languages: [{ code: "es", label: "Spanish" }],
  },
  {
    code: "CU", name: "Cuba", atlas: "Cuba", flag: "🇨🇺",
    lat: 22, lon: -79.5, region: "Latin America",
    highlights: "ICAIC's revolutionary cinema, Tomás Gutiérrez Alea, and a documentary habit of looking straight at the everyday.",
    languages: [{ code: "es", label: "Spanish" }],
  },
  {
    code: "BR", name: "Brazil", atlas: "Brazil", flag: "🇧🇷",
    lat: -10, lon: -52, region: "Latin America",
    highlights: "Cinema Novo's hunger for the real, Glauber Rocha's fire, and a modern festival circuit of quiet, precise dramas.",
    languages: [{ code: "pt", label: "Portuguese" }],
  },
  {
    code: "AR", name: "Argentina", atlas: "Argentina", flag: "🇦🇷",
    lat: -35, lon: -64, region: "Latin America",
    highlights: "A film culture that prizes writers: from Leopoldo Torre Nilsson to Lucrecia Martel's humid, disquieting rooms.",
    languages: [{ code: "es", label: "Spanish" }],
  },
  {
    code: "CL", name: "Chile", atlas: "Chile", flag: "🇨🇱",
    lat: -33, lon: -71, region: "Latin America",
    highlights: "Raúl Ruiz's labyrinthine games and Pablo Larraín's cold, formal history lessons.",
    languages: [{ code: "es", label: "Spanish" }],
  },
  {
    code: "CO", name: "Colombia", atlas: "Colombia", flag: "🇨🇴",
    lat: 4, lon: -73, region: "Latin America",
    highlights: "A revived national cinema of heat, rivers and long-held shots — Ciro Guerra's Amazon films led the way.",
    languages: [{ code: "es", label: "Spanish" }],
  },
  {
    code: "PE", name: "Peru", atlas: "Peru", flag: "🇵🇪",
    lat: -10, lon: -76, region: "Latin America",
    highlights: "Claudia Llosa and a small, stubborn art cinema built between Lima and the Andes.",
    languages: [{ code: "es", label: "Spanish" }],
  },
  {
    code: "GB", name: "United Kingdom", atlas: "United Kingdom", flag: "🇬🇧",
    lat: 54, lon: -2.5, region: "Europe",
    highlights: "Kitchen-sink realism, Powell and Pressburger's colour, and a run of great television that films keep borrowing from.",
    languages: [{ code: "en", label: "English" }],
  },
  {
    code: "IE", name: "Ireland", atlas: "Ireland", flag: "🇮🇪",
    lat: 53.2, lon: -8.2, region: "Europe",
    highlights: "Small country, sharp voice: Lenny Abrahamson's intimacy and a boom of Irish-language and coming-of-age films.",
    languages: [{ code: "en", label: "English" }, { code: "ga", label: "Irish" }],
  },
  {
    code: "FR", name: "France", atlas: "France", flag: "🇫🇷",
    lat: 46.6, lon: 2.3, region: "Europe",
    highlights: "The birthplace of cinema and still its most argumentative archive: New Wave, Cinéma du Look, and the Dardenne-adjacent naturalists.",
    languages: [{ code: "fr", label: "French" }],
  },
  {
    code: "DE", name: "Germany", atlas: "Germany", flag: "🇩🇪",
    lat: 51.1, lon: 10.4, region: "Europe",
    highlights: "Expressionism, the New German Cinema of Fassbinder and Herzog, and a Berlin school that films silence and architecture.",
    languages: [{ code: "de", label: "German" }],
  },
  {
    code: "AT", name: "Austria", atlas: "Austria", flag: "🇦🇹",
    lat: 47.6, lon: 14.5, region: "Europe",
    highlights: "Michael Haneke's cold camera and Ulrich Seidl's unblinking portraits of the ordinary.",
    languages: [{ code: "de", label: "German" }],
  },
  {
    code: "IT", name: "Italy", atlas: "Italy", flag: "🇮🇹",
    lat: 42.8, lon: 12.6, region: "Europe",
    highlights: "Neorealism, Fellini's circuses, Leone's widescreen — and a contemporary cinema of family and aftermath.",
    languages: [{ code: "it", label: "Italian" }],
  },
  {
    code: "ES", name: "Spain", atlas: "Spain", flag: "🇪🇸",
    lat: 40.3, lon: -3.7, region: "Europe",
    highlights: "Buñuel's exile, Almodóvar's colour, and a horror tradition that has quietly outgrown its budget.",
    languages: [{ code: "es", label: "Spanish" }, { code: "ca", label: "Catalan" }],
  },
  {
    code: "PT", name: "Portugal", atlas: "Portugal", flag: "🇵🇹",
    lat: 39.6, lon: -8.0, region: "Europe",
    highlights: "Pedro Costa's slow light and a national cinema unafraid of the long, unbroken take.",
    languages: [{ code: "pt", label: "Portuguese" }],
  },
  {
    code: "NL", name: "Netherlands", atlas: "Netherlands", flag: "🇳🇱",
    lat: 52.2, lon: 5.5, region: "Europe",
    highlights: "Documentary as a national form, Verhoeven's early provocation, and a busy co-production industry.",
    languages: [{ code: "nl", label: "Dutch" }],
  },
  {
    code: "BE", name: "Belgium", atlas: "Belgium", flag: "🇧🇪",
    lat: 50.6, lon: 4.7, region: "Europe",
    highlights: "The Dardenne brothers' handheld grace notes and a surrealist streak that never quite left.",
    languages: [{ code: "fr", label: "French" }, { code: "nl", label: "Dutch" }],
  },
  {
    code: "SE", name: "Sweden", atlas: "Sweden", flag: "🇸🇪",
    lat: 62, lon: 15, region: "Nordics",
    highlights: "Bergman's interrogations and a modern run of dry, humane comedies and genre pictures.",
    languages: [{ code: "sv", label: "Swedish" }],
  },
  {
    code: "NO", name: "Norway", atlas: "Norway", flag: "🇳🇴",
    lat: 64.5, lon: 13, region: "Nordics",
    highlights: "Joachim Trier's restless narration and a landscape that keeps sneaking into the frame.",
    languages: [{ code: "no", label: "Norwegian" }],
  },
  {
    code: "DK", name: "Denmark", atlas: "Denmark", flag: "🇩🇰",
    lat: 56, lon: 10, region: "Nordics",
    highlights: "Dogme 95's rules, Vinterberg's second act, and a small industry with an unusually high hit rate.",
    languages: [{ code: "da", label: "Danish" }],
  },
  {
    code: "FI", name: "Finland", atlas: "Finland", flag: "🇫🇮",
    lat: 64, lon: 26, region: "Nordics",
    highlights: "Aki Kaurismäki's deadpan warmth and a deadpan national humour that travels well.",
    languages: [{ code: "fi", label: "Finnish" }],
  },
  {
    code: "IS", name: "Iceland", atlas: "Iceland", flag: "🇮🇸",
    lat: 64.9, lon: -19, region: "Nordics",
    highlights: "A tiny film community that turns weather into a character and co-produces half of Hollywood's sci-fi.",
    languages: [{ code: "is", label: "Icelandic" }],
  },
  {
    code: "PL", name: "Poland", atlas: "Poland", flag: "🇵🇱",
    lat: 52, lon: 19, region: "Europe",
    highlights: "The Polish Film School, Kieślowski's moral puzzles, and a documentary tradition with nerve.",
    languages: [{ code: "pl", label: "Polish" }],
  },
  {
    code: "CZ", name: "Czechia", atlas: "Czechia", flag: "🇨🇿",
    lat: 49.8, lon: 15.5, region: "Europe",
    highlights: "The Czech New Wave's absurdist streak and a puppet-animation legacy that is still running.",
    languages: [{ code: "cs", label: "Czech" }],
  },
  {
    code: "HU", name: "Hungary", atlas: "Hungary", flag: "🇭🇺",
    lat: 47, lon: 19.5, region: "Europe",
    highlights: "Béla Tarr's long takes and a strong animation and co-production scene in Budapest.",
    languages: [{ code: "hu", label: "Hungarian" }],
  },
  {
    code: "RO", name: "Romania", atlas: "Romania", flag: "🇷🇴",
    lat: 45.9, lon: 25, region: "Europe",
    highlights: "The Romanian New Wave: dry, patient, darkly funny films about institutions and lies.",
    languages: [{ code: "ro", label: "Romanian" }],
  },
  {
    code: "GR", name: "Greece", atlas: "Greece", flag: "🇬🇷",
    lat: 39, lon: 22, region: "Europe",
    highlights: "The Weird Wave — Lanthimos and Tsangari — and a long tradition of open-air summer cinema.",
    languages: [{ code: "el", label: "Greek" }],
  },
  {
    code: "RS", name: "Serbia", atlas: "Serbia", flag: "🇷🇸",
    lat: 44, lon: 21, region: "Europe",
    highlights: "Emir Kusturica's brass bands and a dark, funny Balkan strand of festival cinema.",
    languages: [{ code: "sr", label: "Serbian" }],
  },
  {
    code: "TR", name: "Türkiye", atlas: "Turkey", flag: "🇹🇷",
    lat: 39, lon: 35, region: "Middle East",
    highlights: "Yeşilçam melodrama, Nuri Bilge Ceylan's patient wide shots, and a booming series industry.",
    languages: [{ code: "tr", label: "Turkish" }],
  },
  {
    code: "RU", name: "Russia", atlas: "Russia", flag: "🇷🇺",
    lat: 60, lon: 90, region: "Europe",
    highlights: "Soviet montage, Tarkovsky's icons, and a contemporary cinema split between spectacle and dissent.",
    languages: [{ code: "ru", label: "Russian" }],
  },
  {
    code: "UA", name: "Ukraine", atlas: "Ukraine", flag: "🇺🇦",
    lat: 48.5, lon: 31, region: "Europe",
    highlights: "Dovzhenko's earth, and a young cinema documenting the present with startling immediacy.",
    languages: [{ code: "uk", label: "Ukrainian" }],
  },
  {
    code: "GE", name: "Georgia", atlas: "Georgia", flag: "🇬🇪",
    lat: 42, lon: 43.5, region: "Caucasus",
    highlights: "A slow-cinema outpost: long shots, family tables and a dry, generous sense of humour.",
    languages: [{ code: "ka", label: "Georgian" }],
  },
  {
    code: "IL", name: "Israel", atlas: "Israel", flag: "🇮🇱",
    lat: 31.5, lon: 35, region: "Middle East",
    highlights: "Urgent, argumentative filmmaking — from Amos Gitai to the festival hits about family and service.",
    languages: [{ code: "he", label: "Hebrew" }],
  },
  {
    code: "LB", name: "Lebanon", atlas: "Lebanon", flag: "🇱🇧",
    lat: 33.9, lon: 35.9, region: "Middle East",
    highlights: "Nadine Labaki's street-level warmth and a cinema of reconstruction and memory.",
    languages: [{ code: "ar", label: "Arabic" }],
  },
  {
    code: "IR", name: "Iran", atlas: "Iran", flag: "🇮🇷",
    lat: 32, lon: 53, region: "Middle East",
    highlights: "Kiarostami, Farhadi and Panahi: poetry, moral pressure and films about films.",
    languages: [{ code: "fa", label: "Persian" }],
  },
  {
    code: "SA", name: "Saudi Arabia", atlas: "Saudi Arabia", flag: "🇸🇦",
    lat: 24, lon: 45, region: "Middle East",
    highlights: "A cinema that reopened in 2018 and is already winning festival prizes with first features.",
    languages: [{ code: "ar", label: "Arabic" }],
  },
  {
    code: "EG", name: "Egypt", atlas: "Egypt", flag: "🇪🇬",
    lat: 26, lon: 30, region: "Africa",
    highlights: "The golden age of Cairo musicals and a film industry that once supplied the whole Arab world.",
    languages: [{ code: "ar", label: "Arabic" }],
  },
  {
    code: "MA", name: "Morocco", atlas: "Morocco", flag: "🇲🇦",
    lat: 32, lon: -6, region: "Africa",
    highlights: "A desert backlot for world cinema, and a homegrown scene of quiet, sun-bleached dramas.",
    languages: [{ code: "ar", label: "Arabic" }, { code: "fr", label: "French" }],
  },
  {
    code: "NG", name: "Nigeria", atlas: "Nigeria", flag: "🇳🇬",
    lat: 9, lon: 8, region: "Africa",
    highlights: "Nollywood: the world's most prolific industry, now moving from straight-to-video to cinemas.",
    languages: [{ code: "en", label: "English" }, { code: "yo", label: "Yoruba" }],
  },
  {
    code: "ZA", name: "South Africa", atlas: "South Africa", flag: "🇿🇦",
    lat: -29, lon: 24, region: "Africa",
    highlights: "A politically charged cinema of the townships plus a serious service industry for international shoots.",
    languages: [{ code: "en", label: "English" }, { code: "af", label: "Afrikaans" }],
  },
  {
    code: "IN", name: "India", atlas: "India", flag: "🇮🇳",
    lat: 22, lon: 79, region: "South Asia",
    highlights: "The world's largest film culture: Bombay spectacle, Bengali humanism, and parallel cinemas in a dozen languages.",
    languages: [{ code: "hi", label: "Hindi" }, { code: "ta", label: "Tamil" }, { code: "te", label: "Telugu" }, { code: "ml", label: "Malayalam" }, { code: "bn", label: "Bengali" }],
  },
  {
    code: "PK", name: "Pakistan", atlas: "Pakistan", flag: "🇵🇰",
    lat: 30, lon: 69, region: "South Asia",
    highlights: "Lollywood's Lahore studios and a new wave of festival films about family and borders.",
    languages: [{ code: "ur", label: "Urdu" }],
  },
  {
    code: "BD", name: "Bangladesh", atlas: "Bangladesh", flag: "🇧🇩",
    lat: 23.7, lon: 90.4, region: "South Asia",
    highlights: "A documentary-first tradition and a steady line of gentle, socially exact dramas.",
    languages: [{ code: "bn", label: "Bengali" }],
  },
  {
    code: "LK", name: "Sri Lanka", atlas: "Sri Lanka", flag: "🇱🇰",
    lat: 7, lon: 81, region: "South Asia",
    highlights: "A small, lyrical cinema of islands and railways, long championed at Cannes.",
    languages: [{ code: "si", label: "Sinhala" }],
  },
  {
    code: "CN", name: "China", atlas: "China", flag: "🇨🇳",
    lat: 35, lon: 104, region: "East Asia",
    highlights: "Fifth-generation masters, a wuxia tradition, and a box office that now sets the scale for the region.",
    languages: [{ code: "zh", label: "Chinese" }],
  },
  {
    code: "JP", name: "Japan", atlas: "Japan", flag: "🇯🇵",
    lat: 36.5, lon: 138, region: "East Asia",
    highlights: "Ozu's stillness, Kurosawa's weather, Studio Ghibli's hand-drawn worlds and a deep well of genre craft.",
    languages: [{ code: "ja", label: "Japanese" }],
  },
  {
    code: "KR", name: "South Korea", atlas: "South Korea", flag: "🇰🇷",
    lat: 36.5, lon: 128, region: "East Asia",
    highlights: "Park Chan-wook, Bong Joon-ho and a studio system that lets genre films be about class, grief and appetite.",
    languages: [{ code: "ko", label: "Korean" }],
  },
  {
    code: "TW", name: "Taiwan", atlas: "Taiwan", flag: "🇹🇼",
    lat: 23.7, lon: 121, region: "East Asia",
    highlights: "Hou Hsiao-hsien's long memory, Edward Yang's city films, and a gentle new wave of family stories.",
    languages: [{ code: "zh", label: "Chinese" }],
  },
  {
    code: "TH", name: "Thailand", atlas: "Thailand", flag: "🇹🇭",
    lat: 15.5, lon: 101, region: "Southeast Asia",
    highlights: "Apichatpong's dreamlike forests and a lively genre scene that exports fight choreography worldwide.",
    languages: [{ code: "th", label: "Thai" }],
  },
  {
    code: "VN", name: "Vietnam", atlas: "Vietnam", flag: "🇻🇳",
    lat: 16, lon: 106, region: "Southeast Asia",
    highlights: "A young, fast-moving industry with a streak of lyrical films about the Mekong and memory.",
    languages: [{ code: "vi", label: "Vietnamese" }],
  },
  {
    code: "PH", name: "Philippines", atlas: "Philippines", flag: "🇵🇭",
    lat: 12, lon: 122, region: "Southeast Asia",
    highlights: "A fearless independent scene alongside the world's most devoted melodrama audience.",
    languages: [{ code: "tl", label: "Filipino" }],
  },
  {
    code: "ID", name: "Indonesia", atlas: "Indonesia", flag: "🇮🇩",
    lat: -2, lon: 118, region: "Southeast Asia",
    highlights: "Action that travels and a festival circuit discovering the archipelago's quieter voices.",
    languages: [{ code: "id", label: "Indonesian" }],
  },
  {
    code: "MY", name: "Malaysia", atlas: "Malaysia", flag: "🇲🇾",
    lat: 4, lon: 102, region: "Southeast Asia",
    highlights: "Tsai Ming-liang's Malaysian roots and a multilingual industry of comedies and ghost stories.",
    languages: [{ code: "ms", label: "Malay" }, { code: "zh", label: "Chinese" }],
  },
  {
    code: "AU", name: "Australia", atlas: "Australia", flag: "🇦🇺",
    lat: -25, lon: 134, region: "Oceania",
    highlights: "The Ozploitation boom, a stark outback cinema, and a generation of actors the world keeps borrowing.",
    languages: [{ code: "en", label: "English" }],
  },
  {
    code: "NZ", name: "New Zealand", atlas: "New Zealand", flag: "🇳🇿",
    lat: -42, lon: 173, region: "Oceania",
    highlights: "Jane Campion's early eye, Taika Waititi's comedy, and a film industry built around big productions.",
    languages: [{ code: "en", label: "English" }, { code: "mi", label: "Māori" }],
  },
];

export const COUNTRY_BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));
const COUNTRY_BY_ATLAS = new Map(COUNTRIES.map((c) => [c.atlas, c]));

export function countryForAtlasName(name: string | undefined): FilmCountry | null {
  if (!name) return null;
  return COUNTRY_BY_ATLAS.get(name) ?? null;
}

export const WORLD_SORTS = [
  { id: "popular", label: "Popular films" },
  { id: "top", label: "Highest rated" },
  { id: "hidden", label: "Hidden gems" },
  { id: "classic", label: "Classics" },
  { id: "recent", label: "Recent releases" },
] as const;

export type WorldSort = (typeof WORLD_SORTS)[number]["id"];

export const WORLD_GENRES = [
  "Drama", "Comedy", "Thriller", "Romance", "Action", "Crime", "Mystery",
  "Horror", "Adventure", "Animation", "Documentary", "Fantasy", "Science Fiction", "War",
];

export const WORLD_LANGUAGES = [
  { code: "en", label: "English" }, { code: "fr", label: "French" }, { code: "de", label: "German" },
  { code: "it", label: "Italian" }, { code: "es", label: "Spanish" }, { code: "pt", label: "Portuguese" },
  { code: "ja", label: "Japanese" }, { code: "ko", label: "Korean" }, { code: "zh", label: "Chinese" },
  { code: "hi", label: "Hindi" }, { code: "ta", label: "Tamil" }, { code: "te", label: "Telugu" },
  { code: "ml", label: "Malayalam" }, { code: "th", label: "Thai" }, { code: "vi", label: "Vietnamese" },
  { code: "tr", label: "Turkish" }, { code: "ru", label: "Russian" }, { code: "pl", label: "Polish" },
  { code: "ar", label: "Arabic" }, { code: "fa", label: "Persian" }, { code: "he", label: "Hebrew" },
  { code: "sv", label: "Swedish" }, { code: "da", label: "Danish" }, { code: "no", label: "Norwegian" },
  { code: "fi", label: "Finnish" }, { code: "nl", label: "Dutch" }, { code: "bn", label: "Bengali" },
];
