import { cacheLife } from "next/cache";

export interface Titles {
  romaji: string | null;
  english: string | null;
  native: string | null;
}

export interface AnimeInfo {
  id: number;
  title: Titles;
  cover: string | null;
  format: "TV" | "TV_SHORT" | "MOVIE" | "SPECIAL" | "OVA" | "ONA" | "MUSIC" | null;
  status: "FINISHED" | "RELEASING" | "NOT_YET_RELEASED" | "CANCELLED" | "HIATUS" | null;
  episodes: number | null;
  year: number | null;
  /** AniList HTML: may contain <br>, <i>, <b> and newlines. */
  description: string | null;
  banner: string | null;
  genres: string[];
  season: "WINTER" | "SPRING" | "SUMMER" | "FALL" | null;
  /** 0-100 */
  score: number | null;
  /** Minutes per episode. */
  duration: number | null;
  synonyms: string[];
  /** airingAt is a unix timestamp in seconds. */
  nextEpisode: { number: number; airingAt: number } | null;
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
