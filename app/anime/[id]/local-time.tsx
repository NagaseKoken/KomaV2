"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Formats an instant in the viewer's timezone. The server (and the hydration
 * pass) render a fixed UTC string, then the client swaps in local time, so the
 * markup never mismatches.
 */
export function LocalTime({
  iso,
  withTime = false,
}: {
  iso: string;
  withTime?: boolean;
}) {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const options: Intl.DateTimeFormatOptions = withTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" };

  const date = new Date(iso);
  const text = isClient
    ? new Intl.DateTimeFormat(undefined, options).format(date)
    : new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(date) +
      (withTime ? " UTC" : "");

  return <time dateTime={iso}>{text}</time>;
}
