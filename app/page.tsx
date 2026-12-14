import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { LocalTime } from "@/components/local-time";
import {
  decodeEntities,
  displayTitle,
  getAnime,
  getEmbed,
  getGenres,
  getRecent,
  getSchedule,
  getTrending,
  type AiringEpisode,
  type AnimeCard,
} from "@/lib/taberu";

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-340 flex-col gap-18 px-4 pt-6 pb-24 sm:px-6">
      <Hero />

      <section aria-labelledby="fresh-heading">
        <SectionHeading id="fresh-heading">Out this week</SectionHeading>
        <div className="grid gap-3 md:grid-cols-2">
          <NewEpisodes />
          <AiringSoon />
        </div>
      </section>

      <section aria-labelledby="trending-heading">
        <SectionHeading id="trending-heading">Trending now</SectionHeading>
        <Trending />
      </section>

      <section aria-labelledby="genres-heading">
        <SectionHeading id="genres-heading">Genres</SectionHeading>
        <Genres />
      </section>
    </main>
  );
}

function SectionHeading({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="mb-5 border-b-3 border-ink pb-3 text-[clamp(28px,3.4vw,44px)]/none">
      {children}
    </h2>
  );
}

function Unavailable({ children }: { children: string }) {
  return <p className="py-3 text-ink2">{children}</p>;
}

const label = "font-label text-[13px]/[1.2] font-semibold tracking-[0.12em] uppercase";
const meta = "font-label text-sm/[1.35] font-medium tracking-[0.01em] text-ink2 tabular-nums";

function formatName(format: AnimeCard["format"]) {
  return format?.replace("_", " ") ?? null;
}

/* ---------- Hero: trending #1 ---------- */

// The feature panel stays a dark scene in both color schemes, so it uses fixed
// colors instead of the ink/paper tokens (which swap in dark mode).
const NIGHT = "#141210";
const NIGHT_TEXT = "#f3eee3";

const heroButton =
  "inline-flex h-12 items-center gap-2.5 border-3 border-[#f3eee3] px-4 text-[15px]/none font-bold tracking-[0.06em] uppercase shadow-[4px_4px_0_#f3eee3] transition-[translate,scale,box-shadow] duration-140 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-0.5 hover:shadow-[6px_6px_0_#f3eee3] active:translate-0.5 active:scale-98 active:shadow-[1px_1px_0_#f3eee3] active:duration-80 sm:h-13 sm:px-5.5";

function plainText(html: string) {
  return decodeEntities(html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
}

async function Hero() {
  const top = await getTrending().then(
    (trending) => trending[0],
    () => undefined,
  );
  if (!top) return null;

  // Without the full record the hero still works, just without banner or synopsis.
  const anime = await getAnime(top.id).catch(() => null);
  // latestEpisode can run ahead of the episode list, so only link to an episode that can be watched.
  const watchable =
    anime?.latestEpisode && (await getEmbed(top.id, anime.latestEpisode).catch(() => null))
      ? anime.latestEpisode
      : null;
  const title = displayTitle(top);
  const scene = anime?.banner ?? top.cover;
  const kicker = [formatName(top.format), [anime?.season, top.year].filter(Boolean).join(" "), anime?.studios[0]]
    .filter(Boolean)
    .join(" · ");
  const synopsis = anime?.description ? plainText(anime.description) : null;
  const stamp =
    top.status !== "RELEASING" ? null : anime?.latestEpisode ? `NEW EP ${anime.latestEpisode}` : "AIRING";

  return (
    <section aria-label="Featured">
      <article
        className="relative isolate flex min-h-120 animate-pop flex-col justify-end overflow-hidden border-3 border-ink p-6 md:min-h-110 md:p-9 xl:min-h-140"
        style={{ backgroundColor: NIGHT, color: NIGHT_TEXT }}
      >
        {scene && (
          <Image
            src={scene}
            alt=""
            fill
            preload
            fetchPriority="high"
            sizes="(min-width: 1360px) 1312px, 100vw"
            className={`-z-10 object-cover ${anime?.banner ? "" : "object-[50%_25%]"}`}
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#141210_12%,rgb(20_18_16/0.72)_55%,rgb(20_18_16/0.2)),linear-gradient(to_right,rgb(20_18_16/0.6),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(rgb(243_238_227/0.28)_1px,transparent_1.5px)] bg-size-[7px_7px] mask-[linear-gradient(to_top,#000,transparent_55%)]"
        />

        <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
          {stamp && (
            <span className="inline-grid animate-thunk place-items-center bg-red px-2 pt-1.25 pb-1 font-display text-xs/none tracking-[0.04em] text-on-red">
              {stamp}
            </span>
          )}
          {kicker && <span className={`${label} text-[#d9d3c6]`}>{kicker}</span>}
        </div>

        <h1
          className={`max-w-[12ch] uppercase ${
            title.length > 32
              ? "text-[clamp(28px,6vw,64px)]/[0.95]"
              : "text-[clamp(30px,8.5vw,104px)]/[0.92] md:text-[clamp(48px,7vw,104px)]/[0.92]"
          }`}
        >
          {title}
        </h1>
        {synopsis && <p className="mt-4.5 line-clamp-3 max-w-[46ch] text-[17px] text-[#d9d3c6]">{synopsis}</p>}

        <div className="mt-6.5 flex flex-wrap gap-3.5">
          {watchable && (
            <Link href={`/anime/${top.id}/watch/${watchable}`} className={`${heroButton} bg-red text-on-red`}>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-current">
                <path d="M7 4.5v15l12-7.5z" />
              </svg>
              Watch EP {watchable}
              <span className="sr-only">: {title}</span>
            </Link>
          )}
          <Link
            href={`/anime/${top.id}`}
            className={`${heroButton} ${watchable ? "bg-[#141210] text-[#f3eee3]" : "bg-red text-on-red"}`}
          >
            View anime<span className="sr-only">: {title}</span>
          </Link>
        </div>
      </article>
    </section>
  );
}

/* ---------- Out this week ---------- */

async function NewEpisodes() {
  const episodes = await getRecent().catch(() => null);
  return (
    <FreshPanel
      title="New episodes"
      episodes={episodes?.slice(0, 6) ?? null}
      error="Couldn’t load new episodes right now."
      empty="No new episodes this week."
    />
  );
}

async function AiringSoon() {
  const episodes = await getSchedule(2).catch(() => null);
  return (
    <FreshPanel
      title="Airing soon"
      episodes={episodes?.slice(0, 6) ?? null}
      error="Couldn’t load the airing schedule right now."
      empty="Nothing airing in the next two days."
    />
  );
}

function FreshPanel({
  title,
  episodes,
  error,
  empty,
}: {
  title: string;
  episodes: AiringEpisode[] | null;
  error: string;
  empty: string;
}) {
  return (
    <div className="border-3 border-ink bg-panel px-4 pt-2 pb-3.5 sm:px-5.5">
      <h3 className={`${label} border-b-2 border-ink pt-4 pb-2.5`}>{title}</h3>
      {episodes === null ? (
        <Unavailable>{error}</Unavailable>
      ) : episodes.length === 0 ? (
        <Unavailable>{empty}</Unavailable>
      ) : (
        <ul>
          {episodes.map((item) => (
            <EpisodeRow key={`${item.anime.id}-${item.episode}`} item={item} />
          ))}
        </ul>
      )}
    </div>
  );
}

function EpisodeRow({ item }: { item: AiringEpisode }) {
  const { anime } = item;
  return (
    <li className="border-b-[1.5px] border-sunk last:border-b-0">
      <Link
        href={`/anime/${anime.id}`}
        className="group grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3.5 py-3"
      >
        <div className="relative aspect-3/4 overflow-hidden border-2 border-ink bg-sunk">
          {anime.cover && <Image src={anime.cover} alt="" fill sizes="56px" className="object-cover" />}
        </div>
        <div className="min-w-0">
          <strong className="line-clamp-2 text-base/[1.25] font-semibold group-hover:text-red">
            {displayTitle(anime)}
          </strong>
          <span className={meta}>EP {item.episode}</span>
        </div>
        <span className={`${meta} whitespace-nowrap`}>
          <LocalTime iso={new Date(item.airingAt * 1000).toISOString()} format="weekdayTime" />
        </span>
      </Link>
    </li>
  );
}

/* ---------- Trending ---------- */

async function Trending() {
  const trending = await getTrending().catch(() => null);
  if (!trending) return <Unavailable>Couldn’t load trending anime right now.</Unavailable>;

  return (
    <ul className="grid grid-cols-2 gap-x-3.5 gap-y-5 min-[480px]:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] min-[480px]:gap-x-5 min-[480px]:gap-y-6">
      {trending.slice(0, 12).map((anime, i) => (
        <li key={anime.id}>
          <TrendingCard anime={anime} index={i} />
        </li>
      ))}
    </ul>
  );
}

function TrendingCard({ anime, index }: { anime: AnimeCard; index: number }) {
  const title = displayTitle(anime);
  const format = formatName(anime.format);
  const details = [anime.genres.slice(0, 2).join(" · "), anime.score !== null && `★ ${(anime.score / 10).toFixed(1)}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/anime/${anime.id}`}
      style={{ "--i": index } as CSSProperties}
      className="group isolate flex min-w-0 animate-pop flex-col gap-2.5 [animation-delay:calc(var(--i)*60ms)]"
    >
      <div className="relative aspect-3/4 border-3 border-ink transition-[translate,scale,box-shadow] duration-160 ease-[cubic-bezier(0.16,1,0.3,1)] before:absolute before:inset-0 before:-z-10 before:translate-1 before:bg-[radial-gradient(var(--ink)_1.3px,transparent_1.8px)] before:bg-size-[5px_5px] before:transition-[translate] before:duration-160 before:ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-0.5 group-hover:shadow-[0_0_0_1.5px_var(--ink)] group-hover:before:translate-2 group-active:scale-98">
        <div className="absolute inset-0 overflow-hidden bg-sunk">
          {anime.cover ? (
            <Image
              src={anime.cover}
              alt=""
              fill
              sizes="(min-width: 1360px) 210px, (min-width: 1024px) 25vw, (min-width: 480px) 34vw, 50vw"
              className="object-cover"
            />
          ) : (
            <span aria-hidden="true" className="block p-[7%] font-display text-xl/[1.02] text-ink2 uppercase">
              {title}
            </span>
          )}
        </div>
        {format && (
          <span className="absolute bottom-0 left-0 bg-ink px-2 py-1.5 font-label text-[11px]/none font-bold tracking-[0.12em] text-paper uppercase">
            {format}
          </span>
        )}
      </div>
      <div>
        <h3 className="text-lg/[1.1] group-hover:text-red">{title}</h3>
        {details && <p className={`${meta} mt-1`}>{details}</p>}
      </div>
    </Link>
  );
}

/* ---------- Genres ---------- */

async function Genres() {
  const genres = await getGenres().catch(() => null);
  if (!genres) return <Unavailable>Couldn’t load genres right now.</Unavailable>;

  return (
    <ul className="flex flex-wrap gap-2">
      {genres.map((genre) => (
        <li
          key={genre}
          className="inline-flex h-8.5 items-center border-2 border-ink bg-panel px-3.5 text-sm/none font-semibold"
        >
          {genre}
        </li>
      ))}
    </ul>
  );
}
