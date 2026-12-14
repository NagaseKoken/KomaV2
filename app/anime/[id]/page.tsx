import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Fragment, Suspense, type ReactNode } from "react";
import { LocalTime } from "@/components/local-time";
import {
  decodeEntities,
  displayTitle,
  getAnime,
  getEpisodes,
  parseId,
  type AnimeInfo,
  type Episode,
  type Relation,
} from "@/lib/taberu";

export async function generateMetadata({
  params,
}: PageProps<"/anime/[id]">): Promise<Metadata> {
  const id = parseId((await params).id);
  const anime = id === null ? null : await getAnime(id);
  return { title: anime ? displayTitle(anime) : "Anime not found" };
}

export default function AnimePage({ params }: PageProps<"/anime/[id]">) {
  return (
    <main className="mx-auto max-w-340 px-4 pt-8 pb-24 sm:px-6">
      <Suspense fallback={<DetailFallback />}>
        <AnimeDetail params={params} />
      </Suspense>
    </main>
  );
}

const grid =
  "grid items-start gap-7 md:grid-cols-[minmax(220px,300px)_minmax(0,1fr)] md:gap-8 lg:grid-cols-[minmax(260px,380px)_minmax(0,1fr)] lg:gap-10";
const coverBox =
  "relative aspect-3/4 overflow-hidden border-3 border-ink bg-panel shadow-[10px_10px_0_var(--ink)]";

function DetailFallback() {
  return (
    <div className={grid} aria-busy="true">
      <div className={`${coverBox} max-w-70 bg-sunk md:max-w-none`} />
      <div className="space-y-4 pt-1">
        <div className="h-4 w-16 bg-sunk" />
        <div className="h-16 w-3/4 bg-sunk" />
        <div className="h-4 w-1/2 bg-sunk" />
        <p className="sr-only">Loading anime…</p>
      </div>
    </div>
  );
}

async function AnimeDetail({ params }: Pick<PageProps<"/anime/[id]">, "params">) {
  const id = parseId((await params).id);
  if (id === null) notFound();

  // A failed episode request shouldn't take the whole page down with it.
  const [anime, episodes] = await Promise.all([getAnime(id), getEpisodes(id).catch(() => undefined)]);
  if (!anime) notFound();

  const title = displayTitle(anime);
  const firstAired = episodes?.find((episode) => episode.aired);
  const stamp =
    anime.status === "RELEASING" ? "AIRING" : anime.status === "NOT_YET_RELEASED" ? "UPCOMING" : null;

  return (
    <>
      {anime.banner && (
        <div className="relative mb-8 h-28 overflow-hidden border-3 border-ink bg-sunk sm:h-40 lg:h-52">
          <Image
            src={anime.banner}
            alt=""
            fill
            loading="eager"
            sizes="(min-width: 1360px) 1312px, 100vw"
            className="object-cover"
          />
        </div>
      )}

      <div className={grid}>
        <div className="max-w-70 animate-pop md:sticky md:top-24 md:max-w-none">
          <div className={coverBox}>
            {anime.cover ? (
              <Image
                src={anime.cover}
                alt={`${title} cover art`}
                fill
                preload
                fetchPriority="high"
                sizes="(min-width: 1024px) 380px, (min-width: 768px) 300px, 280px"
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-sunk p-[7%] font-display text-3xl/[1.02] text-ink2 uppercase">
                {title}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-label text-[13px]/[1.2] font-semibold tracking-[0.12em] uppercase">
              {anime.format ? anime.format.replace("_", " ") : "Anime"}
            </span>
            {stamp && (
              <span className="inline-grid animate-thunk place-items-center border-[2.5px] border-red bg-panel/70 px-2 dark:bg-panel/85 pt-1.25 pb-1 font-display text-xs/none tracking-[0.04em] text-red">
                {stamp}
              </span>
            )}
          </div>

          <h1 className="mt-2.5 text-[clamp(32px,9.5vw,88px)]/[0.95] wrap-break-word hyphens-auto uppercase">{title}</h1>
          {anime.title.native && anime.title.native.toLowerCase() !== title.toLowerCase() && (
            <p lang="ja" className="mt-3 text-lg text-ink2">
              {anime.title.native}
            </p>
          )}

          <Facts anime={anime} />

          {anime.genres.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Genres">
              {anime.genres.map((genre) => (
                <li
                  key={genre}
                  className="inline-flex h-8.5 items-center border-2 border-ink bg-panel px-3.5 text-sm/none font-semibold"
                >
                  {genre}
                </li>
              ))}
            </ul>
          )}

          {anime.description && (
            <div className="mt-5.5 flex max-w-[62ch] flex-col gap-3 text-lg">{renderSynopsis(anime.description)}</div>
          )}

          {anime.nextEpisode && (
            <p className="mt-6 inline-block border-l-6 border-red pl-3 font-label text-[15px]/[1.3] font-semibold tracking-[0.06em] uppercase">
              EP {anime.nextEpisode.number} airs{" "}
              <LocalTime iso={new Date(anime.nextEpisode.airingAt * 1000).toISOString()} format="dateTime" />
            </p>
          )}

          {firstAired && (
            <div className="mt-6">
              <Link
                href={`/anime/${id}/watch/${firstAired.number}`}
                className="inline-flex h-12 items-center gap-2.5 border-3 border-ink bg-red px-4 text-[15px]/none font-bold tracking-[0.06em] text-on-red uppercase shadow-[4px_4px_0_var(--ink)] transition-[translate,scale,box-shadow] duration-140 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-0.5 hover:shadow-[6px_6px_0_var(--ink)] active:translate-0.5 active:scale-98 active:shadow-[1px_1px_0_var(--ink)] active:duration-80 sm:h-13 sm:px-5.5"
              >
                <PlayIcon className="size-5" />
                Start EP {firstAired.number}
              </Link>
            </div>
          )}

          <Related anime={anime} />

          <section aria-labelledby="episodes-heading" className="mt-11">
            <div className="flex border-b-3 border-ink">
              <h2
                id="episodes-heading"
                className="-mb-0.75 border-3 border-b-0 border-ink bg-panel px-4.5 py-3.5 font-body text-sm/none font-bold tracking-[0.08em] uppercase"
              >
                Episodes
              </h2>
            </div>
            {episodes && episodes.length > 0 ? (
              <ol>
                {episodes.map((episode) => (
                  <EpisodeRow key={episode.number} episode={episode} href={`/anime/${id}/watch/${episode.number}`} />
                ))}
              </ol>
            ) : (
              <p className="py-6 text-ink2">
                {episodes === undefined ? "Episodes couldn’t be loaded right now." : "No episode info yet."}
              </p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

const SEASONS = { WINTER: "Winter", SPRING: "Spring", SUMMER: "Summer", FALL: "Fall" } as const;
const STATUSES = {
  FINISHED: "Finished",
  RELEASING: "Airing",
  NOT_YET_RELEASED: "Not yet aired",
  CANCELLED: "Cancelled",
  HIATUS: "On hiatus",
} as const;

function Facts({ anime }: { anime: AnimeInfo }) {
  const facts: ReactNode[] = [];
  if (anime.score !== null)
    facts.push(
      <>
        <span aria-hidden="true">★</span>
        <span className="sr-only">Score</span> {(anime.score / 10).toFixed(1)}
      </>,
    );
  const when = [anime.season && SEASONS[anime.season], anime.year].filter(Boolean).join(" ");
  if (when) facts.push(when);
  if (anime.episodes !== null) facts.push(`${anime.episodes} ${anime.episodes === 1 ? "episode" : "episodes"}`);
  if (anime.duration !== null) facts.push(`${anime.duration} min`);
  if (anime.studios.length > 0) facts.push(anime.studios.length <= 2 ? anime.studios.join(", ") : anime.studios[0]);
  if (anime.status) facts.push(STATUSES[anime.status]);
  if (facts.length === 0) return null;

  return (
    <ul className="my-4.5 flex flex-wrap gap-x-5 gap-y-2 font-label text-sm/[1.35] font-medium tracking-[0.01em] text-ink2 tabular-nums">
      {facts.map((fact, i) => (
        <li key={i}>{fact}</li>
      ))}
    </ul>
  );
}

// Earlier entries in this list sort first; the rest keep Taberu's order.
const RELATION_ORDER = ["PREQUEL", "SEQUEL", "PARENT", "SOURCE", "SIDE_STORY", "SPIN_OFF", "ALTERNATIVE"];
const RELATION_FIRST = 4;

/** "SIDE_STORY" -> "Side story", "TV_SHORT" -> "TV short". */
function humanize(value: string) {
  const text = value
    .split("_")
    .map((word) => (["TV", "OVA", "ONA"].includes(word) ? word : word.toLowerCase()))
    .join(" ");
  return text[0].toUpperCase() + text.slice(1);
}

function Related({ anime }: { anime: AnimeInfo }) {
  const rank = (relation: Relation) => Math.min(RELATION_ORDER.indexOf(relation.relation), RELATION_FIRST);
  const relations = anime.relations
    .filter((relation) => RELATION_ORDER.includes(relation.relation))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 8);
  if (relations.length === 0) return null;

  return (
    <section aria-labelledby="related-heading" className="mt-11">
      <div className="flex border-b-3 border-ink">
        <h2
          id="related-heading"
          className="-mb-0.75 border-3 border-b-0 border-ink bg-panel px-4.5 py-3.5 font-body text-sm/none font-bold tracking-[0.08em] uppercase"
        >
          Related
        </h2>
      </div>
      <ul className="mt-5 grid gap-3 lg:grid-cols-2">
        {relations.map((relation) => (
          <li key={`${relation.relation}-${relation.id}`}>
            <RelatedCard relation={relation} format={anime.format} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function RelatedCard({ relation, format }: { relation: Relation; format: AnimeInfo["format"] }) {
  const title = displayTitle(relation);
  // Only name the format when it differs from this anime's: "Sequel", but "Source · Novel".
  const kind = [humanize(relation.relation), relation.format && relation.format !== format && humanize(relation.format)]
    .filter(Boolean)
    .join(" · ");
  const body = (
    <>
      <div className="relative aspect-3/4 overflow-hidden border-2 border-ink bg-sunk">
        {relation.cover && <Image src={relation.cover} alt="" fill sizes="56px" className="object-cover" />}
      </div>
      <div className="min-w-0">
        <span className="font-label text-[13px]/[1.2] font-semibold tracking-[0.12em] text-ink2 uppercase">{kind}</span>
        <strong className="line-clamp-2 text-base/[1.25] font-bold group-hover:text-red">{title}</strong>
      </div>
    </>
  );
  const card = "grid h-full grid-cols-[56px_minmax(0,1fr)] items-center gap-3.5 border-3 border-ink bg-panel p-3";

  // There is no manga page, so manga relations aren't links.
  return relation.type === "ANIME" ? (
    <Link href={`/anime/${relation.id}`} className={`group ${card}`}>
      {body}
    </Link>
  ) : (
    <div className={card}>{body}</div>
  );
}

function PlayIcon({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`shrink-0 fill-current ${className}`}>
      <path d="M7 4.5v15l12-7.5z" />
    </svg>
  );
}

function EpisodeRow({ episode, href }: { episode: Episode; href: string }) {
  const name = episode.title ?? episode.titleRomaji ?? `Episode ${episode.number}`;
  const locked = !episode.aired;
  const row =
    "grid grid-cols-[112px_minmax(0,1fr)] items-center gap-x-4.5 gap-y-1 border-b-[1.5px] border-sunk py-3.5 sm:grid-cols-[148px_minmax(0,1fr)_auto]";

  const body = (
    <>
      <div
        className={`relative row-span-2 aspect-video overflow-hidden border-2 border-ink bg-sunk sm:row-span-1 ${locked ? "opacity-50" : ""}`}
      >
        {episode.image ? (
          <Image src={episode.image} alt="" fill sizes="(min-width: 640px) 148px, 112px" className="object-cover" />
        ) : (
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-2xl text-ink2">
            {episode.number}
          </span>
        )}
        {!locked && (
          <span className="absolute inset-0 grid place-items-center bg-[rgb(20_18_16/0.45)] text-[#f3eee3] opacity-0 transition-opacity duration-160 group-hover:opacity-100 group-focus-visible:opacity-100">
            <PlayIcon className="size-7" />
          </span>
        )}
      </div>

      <div className="min-w-0">
        <span className="font-label text-[13px]/[1.2] font-semibold tracking-[0.12em] text-ink2 uppercase">
          EP {episode.number}
        </span>
        <strong className={`block text-[17px]/[1.25] font-semibold ${locked ? "text-ink2" : "group-hover:text-red"}`}>
          {name}
        </strong>
        {episode.summary && <p className="mt-1 line-clamp-2 text-sm text-ink2">{episode.summary}</p>}
      </div>

      <div className="col-start-2 flex items-center gap-3 font-label text-sm/[1.35] font-medium text-ink2 tabular-nums sm:col-start-3 sm:flex-col sm:items-end sm:gap-0.5">
        {locked && (
          <span className="flex items-center gap-1.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
            >
              <rect x="5" y="11" width="14" height="10" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span className="sr-only">Not aired yet</span>
          </span>
        )}
        {episode.airDate && <LocalTime iso={episode.airDate} />}
        {episode.runtime !== null && <span>{episode.runtime}m</span>}
      </div>
    </>
  );

  return (
    <li>
      {locked ? (
        <div className={row}>{body}</div>
      ) : (
        <Link href={href} className={`group ${row}`}>
          {body}
        </Link>
      )}
    </li>
  );
}

/* ---------- Synopsis: AniList HTML -> React nodes, no innerHTML ---------- */

type SynopsisNode = string | { tag: "em" | "strong"; children: SynopsisNode[] };

function parseInline(html: string): SynopsisNode[] {
  const root: SynopsisNode[] = [];
  const stack: { tag: "em" | "strong"; children: SynopsisNode[] }[] = [];
  const current = () => (stack.length ? stack[stack.length - 1].children : root);

  const tagPattern = /<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi;
  let last = 0;
  for (const match of html.matchAll(tagPattern)) {
    const text = html.slice(last, match.index);
    if (text) current().push(decodeEntities(text));
    last = match.index + match[0].length;

    const name = match[2].toLowerCase();
    const tag = name === "i" || name === "em" ? "em" : name === "b" || name === "strong" ? "strong" : null;
    if (!tag) continue; // strip anything else, keep its text

    if (match[1]) {
      const open = stack.findLastIndex((node) => node.tag === tag);
      if (open !== -1) stack.length = open; // close it (and anything left open inside it)
    } else {
      const node: { tag: "em" | "strong"; children: SynopsisNode[] } = { tag, children: [] };
      current().push(node);
      stack.push(node);
    }
  }
  const rest = html.slice(last);
  if (rest) current().push(decodeEntities(rest));
  return root;
}

function renderNodes(nodes: SynopsisNode[]): ReactNode {
  return nodes.map((node, i) => {
    if (typeof node === "string") return <Fragment key={i}>{node}</Fragment>;
    const Tag = node.tag;
    return <Tag key={i}>{renderNodes(node.children)}</Tag>;
  });
}

function renderSynopsis(html: string) {
  return html
    .split(/(?:\s*(?:<br\s*\/?>|\n)\s*)+/i)
    .filter((paragraph) => paragraph.trim())
    .map((paragraph, i) => <p key={i}>{renderNodes(parseInline(paragraph))}</p>);
}
