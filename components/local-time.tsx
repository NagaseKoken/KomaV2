"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

const FORMATS = {
  date: { dateStyle: "medium" },
  dateTime: { dateStyle: "medium", timeStyle: "short" },
  /** e.g. "Mon 9:00 PM" */
  weekdayTime: { weekday: "short", hour: "numeric", minute: "2-digit" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

/**
 * Formats an instant in the viewer's timezone. The server (and the hydration
 * pass) render a fixed UTC string, then the client swaps in local time, so the
 * markup never mismatches.
 */
export function LocalTime({ iso, format = "date" }: { iso: string; format?: keyof typeof FORMATS }) {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const options: Intl.DateTimeFormatOptions = FORMATS[format];
  const date = new Date(iso);
  const text = isClient
    ? new Intl.DateTimeFormat(undefined, options).format(date)
    : new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(date) +
      (format === "date" ? "" : " UTC");

  return <time dateTime={iso}>{text}</time>;
}
