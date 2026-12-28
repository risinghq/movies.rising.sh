import type { WrappedSummary } from "@/domain/insights/wrapped";

const numberFormatter = new Intl.NumberFormat("en-US");
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** The index of the highest count, and the first one of a tie. */
export function peakOf(counts: readonly number[]): number {
  return counts.indexOf(Math.max(...counts));
}

export type Unit = readonly [one: string, many: string];

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

export function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

// Tenths of an hour under 10h, whole hours above, so headline figures stay legible.
export function formatHours(minutes: number): string {
  if (minutes === 0) return "0h";
  const hours = minutes / 60;
  if (hours >= 10) return `${Math.round(hours)}h`;
  return `${hours.toFixed(1)}h`;
}

// Prefer watch time when runtimes are known; fall back to a watch count when not.
export function formatMetric(minutes: number, watchCount: number): string {
  if (minutes > 0) return `${formatHours(minutes)} watched`;
  return watchCount === 1 ? "1 watch" : `${watchCount} watches`;
}

export function formatShare(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function againstLastYear(wrapped: WrappedSummary): string | null {
  const { previous } = wrapped.history;
  if (!previous || previous.minutes === 0 || wrapped.totalMinutes === 0) return null;
  const change = (wrapped.totalMinutes - previous.minutes) / previous.minutes;
  const percent = Math.round(Math.abs(change) * 100);
  if (percent === 0) return `about the same as ${previous.year}.`;
  return `${percent}% ${change > 0 ? "more" : "less"} than ${previous.year}.`;
}

export function formatDay(date: string): string {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`));
}
