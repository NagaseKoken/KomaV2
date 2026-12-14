"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Reads the event name out of a player postMessage. The payload is expected to
 * look like `{ source: "aniembed", type: "event", name: "ended", data }`, but
 * the shape isn't documented, so anything unexpected is ignored.
 */
function eventName(payload: unknown): string | null {
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      return null;
    }
  }
  if (!payload || typeof payload !== "object") return null;
  const message = payload as Record<string, unknown>;
  if (message.source !== undefined && message.source !== "aniembed") return null;
  const name = message.name ?? message.type ?? message.event;
  return typeof name === "string" ? name : null;
}

export function Player({
  animeId,
  animeTitle,
  episode,
  url,
  origin,
  prev,
  next,
  nextTitle,
}: {
  animeId: number;
  animeTitle: string;
  episode: number;
  url: string;
  origin: string;
  prev: number | null;
  next: number | null;
  nextTitle: string | null;
}) {
  const router = useRouter();
  const iframe = useRef<HTMLIFrameElement>(null);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const watch = (n: number) => `/anime/${animeId}/watch/${n}`;
    function onMessage(event: MessageEvent) {
      if (event.origin !== origin || event.source !== iframe.current?.contentWindow) return;
      switch (eventName(event.data)) {
        case "previous":
          if (prev !== null) router.push(watch(prev));
          break;
        case "next":
          if (next !== null) router.push(watch(next));
          break;
        case "ended":
          setEnded(true);
          break;
        case "play":
        case "seeked":
          setEnded(false);
          break;
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [animeId, origin, prev, next, router]);

  return (
    <>
      <iframe
        ref={iframe}
        src={url}
        title={`${animeTitle}, episode ${episode}`}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
        referrerPolicy="origin"
        className="absolute inset-0 size-full border-0"
      />
      {ended &&
        (next !== null ? (
          <EndCard stamp="UP NEXT" kicker={`EP ${next}`} title={nextTitle ?? `Episode ${next}`}>
            <Link
              href={`/anime/${animeId}/watch/${next}`}
              className={`${smallButton} border-t-ink bg-t-red text-t-bg shadow-[3px_3px_0_var(--t-ink)]`}
            >
              Play<span className="sr-only"> episode {next}</span>
            </Link>
          </EndCard>
        ) : (
          <EndCard stamp="END" kicker="Latest episode" title="You’re caught up">
            <Link
              href={`/anime/${animeId}`}
              className={`${smallButton} border-t-ink bg-t-panel text-t-ink shadow-[3px_3px_0_var(--t-ink)]`}
            >
              Back to anime
            </Link>
          </EndCard>
        ))}
    </>
  );
}

const smallButton =
  "inline-flex h-10 shrink-0 items-center border-3 px-3.5 text-[13px]/none font-bold tracking-[0.06em] uppercase transition-[translate,scale,box-shadow] duration-140 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-0.5 active:translate-0.5 active:scale-98";

function EndCard({
  stamp,
  kicker,
  title,
  children,
}: {
  stamp: string;
  kicker: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className="absolute top-4 right-4 flex max-w-[calc(100%-2rem)] animate-pop items-center gap-3.5 border-3 border-t-ink bg-t-panel py-3 pr-3.5 pl-4 text-t-ink sm:top-6 sm:right-6 sm:max-w-sm"
    >
      <span className="absolute -top-3.5 -left-3.5 inline-grid -rotate-8 place-items-center bg-t-red px-2 pt-1.25 pb-1 font-display text-xs/none tracking-[0.04em] text-t-bg">
        {stamp}
      </span>
      <div className="min-w-0">
        <span className="font-label text-sm/[1.35] font-medium tracking-[0.01em] text-t-ink2">{kicker}</span>
        <strong className="line-clamp-2 text-[15px]/[1.25] font-semibold">{title}</strong>
      </div>
      {children}
    </div>
  );
}

/** The drawer's scrolling list; brings the current episode into view without scrolling the page. */
export function DrawerList({ current, children }: { current: number; children: ReactNode }) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = list.current;
    const row = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !row) return;
    // The list is position: relative, so the row's offsetTop is measured from it.
    el.scrollTop = row.offsetTop - (el.clientHeight - row.offsetHeight) / 2;
  }, [current]);

  return (
    <ol ref={list} className="relative overflow-y-auto overscroll-contain px-2.5 py-1.5">
      {children}
    </ol>
  );
}
