import type { MediaType, TitleDetail, TitleLite } from "./types";

/**
 * Offline catalogue. Used ONLY when TMDB_API_KEY is not configured, so the product is
 * explorable before an API key exists. It deliberately carries no third-party scores:
 * every rating renders as "Not available" until a licensed source is connected.
 * Artwork is drawn in-app rather than hot-linked, so nothing is misrepresented.
 */
type Seed = {
  t: string;
  y: number;
  type?: MediaType;
  g: string[];
  dir: string;
  run: number;
  lang: string;
  cert: string | null;
  ov: string;
  cast?: string[];
  kw: string[];
  tags?: string[];
};

const SEEDS: Seed[] = [
  { t: "Interstellar", y: 2014, g: ["Science Fiction", "Drama", "Adventure"], dir: "Christopher Nolan", run: 169, lang: "English", cert: "PG-13", ov: "With Earth's crops failing, a former pilot leads a small crew through a wormhole near Saturn in search of a habitable world — and a way back to his daughter.", cast: ["Matthew McConaughey", "Anne Hathaway", "Jessica Chastain"], kw: ["space exploration", "time", "family", "sacrifice", "philosophy"], tags: ["gems", "mind", "epic"] },
  { t: "Inception", y: 2010, g: ["Science Fiction", "Thriller", "Action"], dir: "Christopher Nolan", run: 148, lang: "English", cert: "PG-13", ov: "A thief who steals secrets from inside dreams is offered one last job: planting an idea in a target's mind without him ever knowing.", cast: ["Leonardo DiCaprio", "Joseph Gordon-Levitt", "Elliot Page"], kw: ["dreams", "heist", "mind-bending", "time"], tags: ["mind", "twist"] },
  { t: "The Dark Knight", y: 2008, g: ["Action", "Crime", "Drama"], dir: "Christopher Nolan", run: 152, lang: "English", cert: "PG-13", ov: "Batman, Lieutenant Gordon and DA Harvey Dent take on a criminal mastermind who wants to prove that anyone can be broken.", cast: ["Christian Bale", "Heath Ledger", "Aaron Eckhart"], kw: ["vigilante", "chaos", "morality", "crime"], tags: ["epic", "dark"] },
  { t: "Oppenheimer", y: 2023, g: ["Drama", "History"], dir: "Christopher Nolan", run: 180, lang: "English", cert: "R", ov: "The story of J. Robert Oppenheimer, the physicist who led the Manhattan Project and then spent the rest of his life reckoning with what it unleashed.", cast: ["Cillian Murphy", "Emily Blunt", "Robert Downey Jr."], kw: ["biography", "science", "war", "guilt"], tags: ["epic", "slow", "true"] },
  { t: "Parasite", y: 2019, g: ["Thriller", "Drama", "Comedy"], dir: "Bong Joon-ho", run: 132, lang: "Korean", cert: "R", ov: "A poor family talks its way into the household of a wealthy one, and the arrangement curdles into something far darker than either side planned.", cast: ["Song Kang-ho", "Lee Sun-kyun", "Cho Yeo-jeong"], kw: ["class", "family", "satire", "twist"], tags: ["gems", "twist", "dark"] },
  { t: "Memories of Murder", y: 2003, g: ["Crime", "Drama", "Thriller"], dir: "Bong Joon-ho", run: 131, lang: "Korean", cert: null, ov: "Two mismatched detectives hunt a serial killer in a rain-soaked Korean province where the system is as broken as the case.", kw: ["serial killer", "investigation", "obsession", "true events"], tags: ["gems", "true", "slow"] },
  { t: "Spirited Away", y: 2001, g: ["Animation", "Fantasy", "Family"], dir: "Hayao Miyazaki", run: 125, lang: "Japanese", cert: "PG", ov: "A ten-year-old wanders into a bathhouse for spirits and must work there to win back her parents and her name.", kw: ["spirits", "coming of age", "hand-drawn", "magic"], tags: ["anime", "comfort", "family"] },
  { t: "Your Name", y: 2016, g: ["Animation", "Romance", "Fantasy"], dir: "Makoto Shinkai", run: 106, lang: "Japanese", cert: "PG", ov: "A boy in Tokyo and a girl in the countryside begin swapping bodies while they sleep, and the connection between them turns out to bend time.", kw: ["body swap", "longing", "time", "fate"], tags: ["anime", "romantic", "emotional"] },
  { t: "Perfect Days", y: 2023, g: ["Drama"], dir: "Wim Wenders", run: 124, lang: "Japanese", cert: "PG", ov: "A Tokyo toilet cleaner finds quiet meaning in routine, cassette tapes and the light through trees.", kw: ["routine", "stillness", "city", "gentle"], tags: ["gems", "comfort", "slow"] },
  { t: "Whiplash", y: 2014, g: ["Drama", "Music"], dir: "Damien Chazelle", run: 106, lang: "English", cert: "R", ov: "A jazz drummer and a conductor who believes genius is beaten into people push each other towards something brilliant and ugly.", kw: ["ambition", "obsession", "music", "mentor"], tags: ["intense", "underrated"] },
  { t: "La La Land", y: 2016, g: ["Romance", "Drama", "Music"], dir: "Damien Chazelle", run: 128, lang: "English", cert: "PG-13", ov: "A jazz pianist and an aspiring actress fall in love in Los Angeles while their careers pull in opposite directions.", cast: ["Ryan Gosling", "Emma Stone"], kw: ["ambition", "romance", "musical", "bittersweet"], tags: ["date", "romantic", "emotional"] },
  { t: "Everything Everywhere All at Once", y: 2022, g: ["Science Fiction", "Comedy", "Adventure"], dir: "Daniel Kwan, Daniel Scheinert", run: 139, lang: "English", cert: "R", ov: "A laundromat owner drowning in tax paperwork discovers she is the only version of herself who can hold the multiverse together — if she can also hold her family together.", cast: ["Michelle Yeoh", "Ke Huy Quan", "Stephanie Hsu"], kw: ["multiverse", "family", "absurd", "motherhood"], tags: ["mind", "funny", "emotional", "feelgood"] },
  { t: "Arrival", y: 2016, g: ["Science Fiction", "Drama", "Mystery"], dir: "Denis Villeneuve", run: 116, lang: "English", cert: "PG-13", ov: "A linguist is recruited to talk to alien visitors, and the language she learns rearranges how she experiences her own life.", cast: ["Amy Adams", "Jeremy Renner"], kw: ["first contact", "language", "time", "grief"], tags: ["mind", "emotional", "slow"] },
  { t: "Blade Runner 2049", y: 2017, g: ["Science Fiction", "Drama", "Mystery"], dir: "Denis Villeneuve", run: 164, lang: "English", cert: "R", ov: "A replicant blade runner uncovers a secret that could change the balance between humans and the machines built to serve them.", cast: ["Ryan Gosling", "Harrison Ford", "Ana de Armas"], kw: ["androids", "identity", "future city", "memory"], tags: ["mind", "slow", "dark"] },
  { t: "Dune", y: 2021, g: ["Science Fiction", "Adventure"], dir: "Denis Villeneuve", run: 155, lang: "English", cert: "PG-13", ov: "The heir of a noble house is thrown into a desert war over the most valuable substance in the universe.", cast: ["Timothée Chalamet", "Rebecca Ferguson", "Zendaya"], kw: ["desert", "prophecy", "empire", "epic"], tags: ["epic", "adventure"] },
  { t: "Prisoners", y: 2013, g: ["Thriller", "Crime", "Drama"], dir: "Denis Villeneuve", run: 153, lang: "English", cert: "R", ov: "When two girls vanish, a father takes the search into his own hands while a detective works the case from the other side of the law.", kw: ["abduction", "obsession", "faith", "investigation"], tags: ["dark", "slow", "twist"] },
  { t: "Mad Max: Fury Road", y: 2015, g: ["Action", "Adventure", "Science Fiction"], dir: "George Miller", run: 120, lang: "English", cert: "R", ov: "A drifter and a rebel commander flee a warlord across a wasteland in one long, roaring chase.", kw: ["wasteland", "chase", "practical effects", "liberation"], tags: ["adventure", "intense", "epic"] },
  { t: "The Grand Budapest Hotel", y: 2014, g: ["Comedy", "Adventure", "Drama"], dir: "Wes Anderson", run: 99, lang: "English", cert: "R", ov: "A legendary concierge and his lobby boy get tangled in a stolen painting, a family fortune and the end of an era.", kw: ["symmetry", "whimsy", "caper", "friendship"], tags: ["funny", "comfort", "feelgood"] },
  { t: "Moonlight", y: 2016, g: ["Drama"], dir: "Barry Jenkins", run: 111, lang: "English", cert: "R", ov: "Three chapters in the life of a young Black man in Miami, tracing who he is allowed to become.", kw: ["identity", "masculinity", "coming of age", "tenderness"], tags: ["emotional", "slow", "gems"] },
  { t: "Past Lives", y: 2023, g: ["Romance", "Drama"], dir: "Celine Song", run: 105, lang: "English", cert: "PG-13", ov: "Two childhood friends separated by emigration reunite in New York twenty years later, for one week that asks what if.", kw: ["longing", "immigration", "what if", "quiet"], tags: ["romantic", "emotional", "date", "slow"] },
  { t: "Portrait of a Lady on Fire", y: 2019, g: ["Romance", "Drama", "History"], dir: "Céline Sciamma", run: 122, lang: "French", cert: "R", ov: "A painter is hired to secretly paint a reluctant bride on a windswept island, and looking becomes its own language.", kw: ["painting", "forbidden love", "gaze", "island"], tags: ["romantic", "gems", "slow", "date"] },
  { t: "Amélie", y: 2001, g: ["Romance", "Comedy"], dir: "Jean-Pierre Jeunet", run: 122, lang: "French", cert: "R", ov: "A shy Parisian waitress decides to quietly rearrange other people's lives for the better, until her own happiness needs arranging.", kw: ["whimsy", "paris", "kindness", "green"], tags: ["feelgood", "comfort", "date", "funny"] },
  { t: "Paddington 2", y: 2017, g: ["Family", "Comedy", "Adventure"], dir: "Paul King", run: 103, lang: "English", cert: "PG", ov: "A very polite bear is framed for theft and sent to prison, where he reforms the entire wing with marmalade sandwiches.", kw: ["kindness", "bear", "prison", "wholesome"], tags: ["feelgood", "comfort", "family", "funny"] },
  { t: "Before Sunrise", y: 1995, g: ["Romance", "Drama"], dir: "Richard Linklater", run: 101, lang: "English", cert: "R", ov: "Two strangers meet on a train and spend one night walking and talking through Vienna before their lives resume.", kw: ["conversation", "one night", "walking", "connection"], tags: ["romantic", "date", "slow"] },
  { t: "Eternal Sunshine of the Spotless Mind", y: 2004, g: ["Romance", "Science Fiction", "Drama"], dir: "Michel Gondry", run: 108, lang: "English", cert: "R", ov: "A couple erases each other from memory after a breakup, and the erasure itself becomes the love story.", kw: ["memory", "breakup", "surreal", "regret"], tags: ["mind", "romantic", "emotional"] },
  { t: "The Shawshank Redemption", y: 1994, g: ["Drama", "Crime"], dir: "Frank Darabont", run: 142, lang: "English", cert: "R", ov: "A banker sentenced to life in prison builds a quiet, decades-long friendship — and a plan.", kw: ["prison", "hope", "friendship", "patience"], tags: ["classic", "emotional", "epic"] },
  { t: "Pulp Fiction", y: 1994, g: ["Crime", "Drama"], dir: "Quentin Tarantino", run: 154, lang: "English", cert: "R", ov: "Hitmen, a boxer and a gangster's wife collide in interlocking Los Angeles stories told out of order.", kw: ["dialogue", "crime", "nonlinear", "cool"], tags: ["classic", "twist"] },
  { t: "Se7en", y: 1995, g: ["Crime", "Thriller", "Mystery"], dir: "David Fincher", run: 127, lang: "English", cert: "R", ov: "Two detectives trail a killer who models his murders on the seven deadly sins, in a city that never stops raining.", kw: ["serial killer", "rain", "morality", "bleak"], tags: ["dark", "twist", "classic"] },
  { t: "Gone Girl", y: 2014, g: ["Thriller", "Drama", "Mystery"], dir: "David Fincher", run: 149, lang: "English", cert: "R", ov: "A woman disappears on her anniversary and the national appetite for a suspect turns on her husband.", kw: ["marriage", "media", "twist", "unreliable"], tags: ["twist", "dark"] },
  { t: "The Social Network", y: 2010, g: ["Drama", "History"], dir: "David Fincher", run: 120, lang: "English", cert: "PG-13", ov: "The founding of a social network, told through depositions and the friendships it cost.", kw: ["startup", "betrayal", "dialogue", "ambition"], tags: ["dialogue"] },
  { t: "Knives Out", y: 2019, g: ["Mystery", "Comedy", "Crime"], dir: "Rian Johnson", run: 130, lang: "English", cert: "PG-13", ov: "A detective with a drawl untangles a wealthy novelist's death while the family sharpens its knives.", kw: ["whodunit", "family", "detective", "satire"], tags: ["funny", "twist", "comfort"] },
  { t: "Get Out", y: 2017, g: ["Horror", "Thriller", "Mystery"], dir: "Jordan Peele", run: 104, lang: "English", cert: "R", ov: "A weekend meeting his girlfriend's family goes from awkward to unbearable to unthinkable.", kw: ["racism", "body horror", "satire", "dread"], tags: ["scary", "twist", "dark"] },
  { t: "Hereditary", y: 2018, g: ["Horror", "Drama", "Mystery"], dir: "Ari Aster", run: 127, lang: "English", cert: "R", ov: "A family funeral opens a door that grief, and something older, keeps walking through.", kw: ["grief", "cult", "dread", "family"], tags: ["scary", "dark"] },
  { t: "Oldboy", y: 2003, g: ["Thriller", "Mystery", "Drama"], dir: "Park Chan-wook", run: 120, lang: "Korean", cert: "R", ov: "A man imprisoned for fifteen years without explanation is released and given five days to find out why.", kw: ["revenge", "twist", "brutal", "mystery"], tags: ["twist", "dark", "gems"] },
  { t: "The Handmaiden", y: 2016, g: ["Thriller", "Drama", "Romance"], dir: "Park Chan-wook", run: 145, lang: "Korean", cert: "R", ov: "A con man's maid infiltrates a Japanese estate, and every layer of the scheme keeps turning over.", kw: ["con", "desire", "estate", "twist"], tags: ["twist", "romantic", "gems"] },
  { t: "City of God", y: 2002, g: ["Crime", "Drama"], dir: "Fernando Meirelles", run: 130, lang: "Portuguese", cert: "R", ov: "Two boys grow up in a Rio favela: one takes pictures, the other takes over the drug trade.", kw: ["favela", "gangs", "coming of age", "photography"], tags: ["gems", "epic"] },
  { t: "Andhadhun", y: 2018, g: ["Thriller", "Comedy", "Crime"], dir: "Sriram Raghavan", run: 139, lang: "Hindi", cert: null, ov: "A pianist pretending to be blind witnesses a murder he was never meant to see, and every attempt to stay safe makes it worse.", kw: ["blind", "murder", "piano", "twist"], tags: ["twist", "funny"] },
  { t: "Tumbbad", y: 2018, g: ["Horror", "Fantasy", "Drama"], dir: "Rahi Anil Barve", run: 104, lang: "Hindi", cert: null, ov: "A family guards a buried secret in a cursed village where greed is the only inheritance.", kw: ["folklore", "greed", "rain", "myth"], tags: ["scary", "gems", "dark"] },
  { t: "Drishyam", y: 2013, g: ["Thriller", "Crime", "Drama"], dir: "Jeethu Joseph", run: 160, lang: "Malayalam", cert: null, ov: "A small-town cable operator builds an unbreakable alibi to protect his family from a police investigation.", kw: ["alibi", "family", "police", "clever"], tags: ["twist", "gems"] },
  { t: "Kumbalangi Nights", y: 2019, g: ["Drama", "Comedy"], dir: "Madhu C. Narayanan", run: 135, lang: "Malayalam", cert: null, ov: "Four brothers in a fishing village learn, badly and then tenderly, how to be a family.", kw: ["brothers", "village", "healing", "warmth"], tags: ["gems", "feelgood", "emotional"] },
  { t: "3 Idiots", y: 2009, g: ["Comedy", "Drama"], dir: "Rajkumar Hirani", run: 170, lang: "Hindi", cert: "PG-13", ov: "Two friends retrace a college friendship built on the idea that chasing excellence beats chasing success.", kw: ["college", "friendship", "ambition", "feelgood"], tags: ["feelgood", "funny", "comfort"] },
  { t: "RRR", y: 2022, g: ["Action", "Drama", "Adventure"], dir: "S. S. Rajamouli", run: 187, lang: "Telugu", cert: null, ov: "Two revolutionaries become unlikely friends in colonial India, in a film that treats every set piece like a myth.", kw: ["friendship", "revolution", "spectacle", "brotherhood"], tags: ["epic", "adventure", "intense"] },
  { t: "Vikram", y: 2022, g: ["Action", "Thriller", "Crime"], dir: "Lokesh Kanagaraj", run: 173, lang: "Tamil", cert: null, ov: "A black-ops investigation into a string of murders keeps finding that the quiet man at the centre is not who anyone thought.", kw: ["undercover", "revenge", "drugs", "twist"], tags: ["intense", "twist"] },
  { t: "Spider-Man: Into the Spider-Verse", y: 2018, g: ["Animation", "Action", "Adventure"], dir: "Bob Persichetti, Peter Ramsey, Rodney Rothman", run: 117, lang: "English", cert: "PG", ov: "A Brooklyn teenager gets bitten, meets a multiverse of other Spider-people, and has to decide he is enough.", kw: ["multiverse", "comic book", "mentor", "identity"], tags: ["feelgood", "adventure", "family"] },
  { t: "Top Gun: Maverick", y: 2022, g: ["Action", "Drama"], dir: "Joseph Kosinski", run: 130, lang: "English", cert: "PG-13", ov: "A legendary test pilot returns to train the next generation for a mission with almost no margin.", kw: ["flight", "legacy", "training", "adrenaline"], tags: ["adventure", "intense", "crowd"] },

  // ---- television ----
  { t: "Breaking Bad", y: 2008, type: "tv", g: ["Drama", "Crime", "Thriller"], dir: "Vince Gilligan", run: 49, lang: "English", cert: "TV-MA", ov: "A chemistry teacher with a terminal diagnosis starts cooking meth, and every season tightens the cost of that choice.", kw: ["crime", "transformation", "family", "slow burn"], tags: ["tv", "dark", "epic"] },
  { t: "Severance", y: 2022, type: "tv", g: ["Science Fiction", "Drama", "Mystery"], dir: "Dan Erickson", run: 50, lang: "English", cert: "TV-MA", ov: "Office workers have surgically split work memories from home memories, and both halves start asking questions.", kw: ["memory", "work", "conspiracy", "surreal"], tags: ["tv", "mind", "slow"] },
  { t: "Dark", y: 2017, type: "tv", g: ["Science Fiction", "Mystery", "Drama"], dir: "Baran bo Odar", run: 55, lang: "German", cert: "TV-MA", ov: "A missing child in a small German town unravels four families and several decades of the same story.", kw: ["time travel", "small town", "family", "determinism"], tags: ["tv", "mind", "dark"] },
  { t: "The Bear", y: 2022, type: "tv", g: ["Drama", "Comedy"], dir: "Christopher Storer", run: 30, lang: "English", cert: "TV-MA", ov: "A fine-dining chef inherits his brother's chaotic sandwich shop and tries to make it work without breaking.", kw: ["restaurant", "grief", "kitchen", "anxiety"], tags: ["tv", "intense", "emotional"] },
  { t: "Fleabag", y: 2016, type: "tv", g: ["Comedy", "Drama"], dir: "Phoebe Waller-Bridge", run: 27, lang: "English", cert: "TV-MA", ov: "A woman narrates her own disasters to camera until the camera is no longer a safe place.", kw: ["grief", "wit", "romance", "fourth wall"], tags: ["tv", "funny", "emotional"] },
  { t: "Attack on Titan", y: 2013, type: "tv", g: ["Animation", "Action", "Fantasy"], dir: "Tetsurō Araki", run: 24, lang: "Japanese", cert: "TV-MA", ov: "Humanity hides behind enormous walls from man-eating giants, until the walls stop being enough.", kw: ["titans", "war", "freedom", "conspiracy"], tags: ["anime", "epic", "dark"] },
  { t: "Death Note", y: 2006, type: "tv", g: ["Animation", "Mystery", "Thriller"], dir: "Tetsurō Araki", run: 23, lang: "Japanese", cert: "TV-14", ov: "A student finds a notebook that kills anyone whose name he writes, and a detective decides to catch him.", kw: ["cat and mouse", "notebook", "morality", "genius"], tags: ["anime", "mind", "twist"] },
  { t: "Cowboy Bebop", y: 1998, type: "tv", g: ["Animation", "Action", "Science Fiction"], dir: "Shinichirō Watanabe", run: 24, lang: "Japanese", cert: "TV-14", ov: "Bounty hunters drift through the solar system, jazz-first, carrying the pasts they keep failing to outrun.", kw: ["bounty hunters", "space", "jazz", "loneliness"], tags: ["anime", "classic", "comfort"] },
  { t: "Frieren: Beyond Journey's End", y: 2023, type: "tv", g: ["Animation", "Fantasy", "Drama"], dir: "Keiichirō Saitō", run: 24, lang: "Japanese", cert: "TV-14", ov: "An elf mage outlives her party and sets out to understand the humans she never took the time to know.", kw: ["fantasy", "grief", "time", "gentle"], tags: ["anime", "emotional", "comfort"] },
  { t: "Arcane", y: 2021, type: "tv", g: ["Animation", "Action", "Fantasy"], dir: "Christian Linke, Alex Yee", run: 40, lang: "English", cert: "TV-14", ov: "Two sisters end up on opposite sides of a city split between the gleaming top and the poisoned undercity.", kw: ["sisters", "class", "steampunk", "painted"], tags: ["anime", "epic"] },
];

const PALETTES: [string, string][] = [
  ["#3a2410", "#0d0a07"],
  ["#132a33", "#080d10"],
  ["#2c1230", "#0d0710"],
  ["#1d2b16", "#080c06"],
  ["#33151a", "#0f0708"],
  ["#1b1d38", "#07070f"],
  ["#2e2416", "#0f0c07"],
  ["#22222a", "#08080a"],
];

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const sampleTitles: TitleDetail[] = SEEDS.map((s, i) => {
  const type = s.type ?? "movie";
  const [p1, p2] = PALETTES[i % PALETTES.length];
  return {
    id: 900000 + i,
    type,
    title: s.t,
    year: String(s.y),
    poster: null,
    backdrop: null,
    overview: s.ov,
    vote: null,
    votes: 0,
    genres: s.g,
    popularity: 1000 - i,
    tagline: null,
    runtime: type === "movie" ? s.run : null,
    seasons: type === "tv" ? 1 : null,
    episodes: type === "tv" ? 10 : null,
    director: type === "movie" ? s.dir : null,
    creators: type === "tv" ? [s.dir] : [],
    cast: (s.cast ?? []).map((name) => ({ name, character: null, profile: null })),
    originalLanguage: s.lang,
    certification: s.cert,
    releaseDate: type === "movie" ? `${s.y}-01-01` : null,
    status: "Released",
    trailer: null,
    providers: [],
    providerRegion: null,
    ratings: {
      imdb: { score: null },
      rtCritics: { score: null },
      rtAudience: { score: null },
      metacritic: { score: null },
      tmdb: { score: null, votes: 0 },
      source: null,
    },
    keywords: s.kw,
    recommendations: [],
    similar: [],
    imdbId: null,
    awards: [],
    // internal-only fields consumed by sample queries
    ...({ _tags: s.tags ?? [], _slug: slug(s.t), _palette: [p1, p2], _dir: s.dir } as any),
  } as unknown as TitleDetail;
});

/** Full records so sample-mode similarity has director/cast/keyword signal. */
export const sampleLite: TitleLite[] = sampleTitles.map((t) => ({ ...t }));

export const paletteFor = (id: number): [string, string] => PALETTES[Math.abs(id) % PALETTES.length];

export const sampleByTitle = new Map(sampleTitles.map((t) => [`${t.type}:${t.id}`, t]));
