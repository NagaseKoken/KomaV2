import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { LocalTime } from "@/components/local-time";
import { displayTitle, getAnime, getEmbed, getEpisodes, parseId, type Episode } from "@/lib/taberu";
import { DrawerList, Player } from "./player";

type Props = PageProps<"/anime/[id]/watch/[ep]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id: rawId, ep: rawEp } = await params;
  const id = parseId(rawId);
  const ep = parseId(rawEp);
  const anime = id === null || ep === null ? null : await getAnime(id);
  return { title: anime && ep !== null ? `EP ${ep} · ${displayTitle(anime)}` : "Episode not found" };
}

export default function WatchPage({ params }: Props) {
  return (
    <main className="theater mx-auto max-w-340 px-4 pt-6 pb-24 sm:px-6">
      <Suspense fallback={<WatchFallback />}>
        <Watch params={params} />
      </Suspense>
    </main>
  );
}

const grid = "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]";
const screen = "relative aspect-video overflow-hidden border-3 border-t-line bg-black";
const drawer =
  "flex max-h-105 flex-col border-3 border-t-line bg-t-panel lg:max-h-[min(78vh,760px)]";
const label = "font-label text-[13px]/[1.2] font-semibold tracking-[0.12em] uppercase";
const meta = "font-label text-sm/[1.35] font-medium tracking-[0.01em] text-t-ink2 tabular-nums";
const smallButton =
  "inline-flex h-10 items-center gap-1.5 border-3 border-t-ink bg-t-panel px-3.5 text-[13px]/none font-bold tracking-[0.06em] text-t-ink uppercase shadow-[3px_3px_0_var(--t-ink)] transition-[translate,scale,box-shadow] duration-140 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-0.5 hover:shadow-[5px_5px_0_var(--t-ink)] active:translate-0.5 active:scale-98 active:shadow-[1px_1px_0_var(--t-ink)] active:duration-80";

function WatchFallback() {
  return (
    <div className={grid} aria-busy="true">
      <div className="min-w-0">
        <div className={screen} />
        <div className="mt-5.5 space-y-3">
          <div className="h-4 w-40 bg-t-panel" />
          <div className="h-9 w-3/4 bg-t-panel" />
        </div>
        <p className="sr-only">Loading episode…</p>
      </div>
      <div className={`${drawer} h-105`} />
    </div>
  );
}

function episodeName(episode: Episode | undefined, n: number) {
  return episode?.title ?? episode?.titleRomaji ?? `Episode ${n}`;
}

async function Watch({ params }: Pick<Props, "params">) {
  const { id: rawId, ep: rawEp } = await params;
  const id = parseId(rawId);
  const ep = parseId(rawEp);
  if (id === null || ep === null) notFound();

  // A failed episode request shouldn't take the whole page down with it.
  const [anime, episodes, embed] = await Promise.all([
    getAnime(id),
    getEpisodes(id).catch(() => undefined),
    getEmbed(id, ep),
  ]);
  if (!anime || !embed) notFound();

  const title = displayTitle(anime);
  const episode = episodes?.find((e) => e.number === ep);
  const facts: ReactNode[] = [];
  if (anime.studios[0]) facts.push(anime.studios[0]);
  const runtime = episode?.runtime ?? anime.duration;
  if (runtime !== null) facts.push(`${runtime} min`);
  if (episode?.airDate) facts.push(<LocalTime iso={episode.airDate} />);

  const watch = (n: number) => `/anime/${id}/watch/${n}`;

  return (
    <div className={grid}>
      <div className="min-w-0">
        <div className={screen}>
          <Player
            key={ep}
            animeId={id}
            animeTitle={title}
            episode={ep}
            url={embed.url}
            origin={embed.origin}
            prev={embed.prev}
            next={embed.next}
            nextTitle={
              embed.next === null ? null : episodeName(episodes?.find((e) => e.number === embed.next), embed.next)
            }
          />
        </div>

        <div className="mt-5.5 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Link href={`/anime/${id}`} className={`${label} inline-flex items-center gap-1 hover:text-t-red`}>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
              >
                <path d="M15 6l-6 6 6 6" />
              </svg>
              {title}
            </Link>
            <h1 className="mt-1.5 text-[clamp(22px,5.6vw,40px)]/[1.05] wrap-break-word uppercase">
              EP {ep} · {episodeName(episode, ep)}
            </h1>
            {facts.length > 0 && (
              <p className={`${meta} mt-1.5`}>
                {facts.map((fact, i) => (
                  <span key={i}>
                    {i > 0 && " · "}
                    {fact}
                  </span>
                ))}
              </p>
            )}
          </div>

          {(embed.prev !== null || embed.next !== null) && (
            <nav aria-label="Episode" className="flex gap-3">
              {embed.prev !== null && (
                <Link href={watch(embed.prev)} className={smallButton}>
                  <span aria-hidden="true">←</span>
                  <span className="sr-only">Previous: </span>EP {embed.prev}
                </Link>
              )}
              {embed.next !== null && (
                <Link href={watch(embed.next)} className={smallButton}>
                  <span className="sr-only">Next: </span>EP {embed.next}
                  <span aria-hidden="true">→</span>
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>

      <aside aria-labelledby="drawer-heading" className={drawer}>
        <div className="flex items-center justify-between gap-3 border-b-2 border-t-line px-4.5 py-4">
          <h2 id="drawer-heading" className="text-lg/none">
            Episodes
          </h2>
          {episodes && episodes.length > 0 && (
            <span className={meta}>
              {episodes.filter((e) => e.aired).length}/{anime.episodes ?? episodes.length} out
            </span>
          )}
        </div>
        {episodes && episodes.length > 0 ? (
          <DrawerList current={ep}>
            {episodes.map((e) => (
              <DrawerRow key={e.number} episode={e} current={e.number === ep} href={watch(e.number)} />
            ))}
          </DrawerList>
        ) : (
          <p className="px-4.5 py-4 text-t-ink2">
            {episodes === undefined ? "Episodes couldn’t be loaded right now." : "No episode info yet."}
          </p>
        )}
      </aside>
    </div>
  );
}

function DrawerRow({ episode, current, href }: { episode: Episode; current: boolean; href: string }) {
  const row = `grid grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-2.5 border-l-3 px-2 py-2.5 ${
    current ? "border-t-red bg-t-bg" : "border-transparent"
  }`;
  const body = (
    <>
      <span className={`font-display text-base/none tabular-nums ${current ? "text-t-red" : "text-t-ink2"}`}>
        {episode.number}
      </span>
      <strong className="text-[15px]/[1.25] font-semibold">{episodeName(episode, episode.number)}</strong>
      {current ? (
        <span className={`${label} text-t-red`}>Now</span>
      ) : !episode.aired ? (
        <span className="text-t-ink2">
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
      ) : episode.runtime !== null ? (
        <span className={meta}>{episode.runtime}m</span>
      ) : null}
    </>
  );

  return (
    <li>
      {episode.aired || current ? (
        <Link href={href} aria-current={current ? "page" : undefined} className={`${row} hover:bg-t-bg`}>
          {body}
        </Link>
      ) : (
        <div className={`${row} opacity-45`}>{body}</div>
      )}
    </li>
  );
}
