import { cacheLife } from "next/cache";

export interface Titles {
  romaji: string | null;
  english: string | null;
  native: string | null;
}

export interface AnimeInfo extends AnimeCard {
  /** AniList HTML: may contain <br>, <i>, <b> and newlines. */
  description: string | null;
  banner: string | null;
  season: "WINTER" | "SPRING" | "SUMMER" | "FALL" | null;
  /** Minutes per episode. */
  duration: number | null;
  synonyms: string[];
  studios: string[];
  /** Number of the latest aired episode. */
  latestEpisode: number | null;
  /** airingAt is a unix timestamp in seconds. */
  nextEpisode: { number: number; airingAt: number } | null;
  relations: Relation[];
}

export interface Relation {
  /** e.g. SOURCE, PREQUEL, SEQUEL, SIDE_STORY, ALTERNATIVE, PARENT, SPIN_OFF. */
  relation: string;
  id: number;
  type: "ANIME" | "MANGA";
  /** AniList media format, e.g. TV, MOVIE, MANGA, NOVEL. */
  format: string | null;
  status: string | null;
  title: Titles;
  cover: string | null;
}

export interface Episode {
  number: number;
  title: string | null;
  titleRomaji: string | null;
  summary: string | null;
  image: string | null;
  /** ISO 8601, UTC. */
  airDate: string | null;
  runtime: number | null;
  aired: boolean;
}

/** Where to watch an episode: an embeddable player URL plus its neighbours. */
export interface EpisodeEmbed {
  provider: string;
  anilistId: number;
  episode: number;
  /** Player iframe URL. */
  url: string;
  /** The player's origin; postMessage events from any other origin are ignored. */
  origin: string;
  /** Neighbouring episode numbers, null at either end. */
  prev: number | null;
  next: number | null;
}

/** The list shape Taberu returns for trending, recent, search and schedule results. */
export interface AnimeCard {
  id: number;
  title: Titles;
  cover: string | null;
  format: "TV" | "TV_SHORT" | "MOVIE" | "SPECIAL" | "OVA" | "ONA" | "MUSIC" | null;
  status: "FINISHED" | "RELEASING" | "NOT_YET_RELEASED" | "CANCELLED" | "HIATUS" | null;
  episodes: number | null;
  year: number | null;
  genres: string[];
  /** 0-100 */
  score: number | null;
}

export interface Paged<T> {
  page: number;
  hasNextPage: boolean;
  results: T[];
}

export interface AiringEpisode {
  episode: number;
  /** Unix timestamp in seconds. */
  airingAt: number;
  anime: AnimeCard;
}

/** Parses a route segment as a positive integer id; null if it isn't one. */
export function parseId(raw: string): number | null {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

export function displayTitle(anime: { id: number; title: Titles }) {
  return anime.title.english ?? anime.title.romaji ?? anime.title.native ?? `Anime ${anime.id}`;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Decodes the HTML entities found in AniList descriptions. */
export function decodeEntities(text: string) {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[body.toLowerCase()] ?? match;
  });
}

export class TaberuError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "TaberuError";
  }
}

export async function taberu<T>(path: string): Promise<T> {
  const base = process.env.TABERU_URL;
  if (!base) throw new Error("TABERU_URL is not set");

  const res = await fetch(new URL(path, base), { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new TaberuError(
      res.status,
      body?.error?.code ?? "UNKNOWN",
      body?.error?.message ?? `Taberu responded ${res.status}`,
    );
  }
  return res.json() as Promise<T>;
}

// Errors thrown out of a "use cache" scope lose their class and fields, so a
// 404 is turned into `null` inside the scope; anything else is rethrown and
// handled by the route's error boundary (thrown results are not cached).

/** Returns null when Taberu has no anime with this id. */
export async function getAnime(id: number): Promise<AnimeInfo | null> {
  "use cache";
  try {
    const anime = await taberu<AnimeInfo>(`/anime/${id}`);
    // Finished shows rarely change; airing ones get new episodes and air times.
    if (anime.status === "FINISHED" || anime.status === "CANCELLED") cacheLife("days");
    else cacheLife("hours");
    return anime;
  } catch (error) {
    if (error instanceof TaberuError && error.status === 404) {
      cacheLife("minutes");
      return null;
    }
    throw error;
  }
}

/** Returns null when Taberu has no anime with this id. */
export async function getEpisodes(id: number): Promise<Episode[] | null> {
  "use cache";
  try {
    const episodes = await taberu<Episode[]>(`/anime/${id}/episodes`);
    cacheLife("hours");
    return episodes;
  } catch (error) {
    if (error instanceof TaberuError && error.status === 404) {
      cacheLife("minutes");
      return null;
    }
    throw error;
  }
}

/** Returns null when the episode doesn't exist or hasn't aired yet. */
export async function getEmbed(id: number, episode: number): Promise<EpisodeEmbed | null> {
  "use cache";
  try {
    const embed = await taberu<EpisodeEmbed>(`/anime/${id}/episodes/${episode}/embed`);
    cacheLife("hours");
    return embed;
  } catch (error) {
    if (error instanceof TaberuError && error.status === 404) {
      cacheLife("minutes");
      return null;
    }
    throw error;
  }
}

// List endpoints: any error is rethrown (and not cached); each home page
// section catches its own so one failed call doesn't take the page down.

export async function getTrending(): Promise<AnimeCard[]> {
  "use cache";
  cacheLife("hours");
  return (await taberu<Paged<AnimeCard>>("/anime/trending")).results;
}

/** Episodes that have already aired, newest first. */
export async function getRecent(): Promise<AiringEpisode[]> {
  "use cache";
  cacheLife("minutes");
  return (await taberu<Paged<AiringEpisode>>("/anime/recent")).results;
}

/** Episodes airing in the next `days` days, soonest first. */
export async function getSchedule(days: number): Promise<AiringEpisode[]> {
  "use cache";
  cacheLife("minutes");
  return taberu<AiringEpisode[]>(`/anime/schedule?days=${days}`);
}

export async function getGenres(): Promise<string[]> {
  "use cache";
  cacheLife("days");
  return taberu<string[]>("/anime/genres");
}
