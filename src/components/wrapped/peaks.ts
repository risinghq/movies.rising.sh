import type { WrappedBucket } from "@/domain/insights/wrapped";
import { formatNumber, joinNames, MONTHS, plural, type Unit, WEEKDAYS } from "./format";

/** Once is not a pattern: a headline needs a bar of at least two. */
const MIN_PATTERN = 2;

export function hasPattern(buckets: readonly { count: number }[]): boolean {
  return buckets.some(({ count }) => count >= MIN_PATTERN);
}

/** More names than this make no headline: then nothing stood out. */
const MAX_NAMES = 3;

/** The index of every bucket that shares the highest count. */
export function peaksOf(buckets: readonly { count: number }[]): number[] {
  const highest = Math.max(1, ...buckets.map(({ count }) => count));
  return buckets.flatMap(({ count }, index) => (count === highest ? [index] : []));
}

/** The number over a highest bar. Bars that share the top stand close, so the unit is left out. */
export function peakLabel(count: number, unit: Unit, peaks: number): string {
  return peaks > 1 ? formatNumber(count) : plural(count, ...unit);
}

/** The names of the highest buckets in one phrase, or null when too many share the top. */
export function peakNames(
  buckets: readonly { count: number }[],
  names: readonly string[],
): string | null {
  const peaks = peaksOf(buckets);
  if (!hasPattern(buckets) || peaks.length > MAX_NAMES) return null;
  return joinNames(peaks.map((index) => names[index] ?? ""));
}

export function busiestMonths(months: WrappedBucket[], whose: "the" | "your"): string {
  const names = peakNames(months, MONTHS);
  if (!names) return "no month stood out";
  return peaksOf(months).length === 1
    ? `${names} was ${whose} busiest month`
    : `${names} were ${whose} busiest months`;
}

/** "Fridays and Saturdays", or null when no day or too many stand out. */
export function busiestWeekdays(weekdays: WrappedBucket[]): string | null {
  return peakNames(
    weekdays,
    WEEKDAYS.map((day) => `${day}s`),
  );
}

/** "Fridays" or "Fri and Sat", for a place with room for one full name. */
export function busiestWeekdaysInShort(weekdays: WrappedBucket[]): string | null {
  if (peaksOf(weekdays).length === 1) return busiestWeekdays(weekdays);
  return peakNames(
    weekdays,
    WEEKDAYS.map((day) => day.slice(0, 3)),
  );
}

/** "71 and 80", or null when the highest buckets are not beside each other. */
export function usualScores(scores: WrappedBucket[]): string | null {
  const peaks = peaksOf(scores);
  const first = peaks[0];
  const last = peaks[peaks.length - 1];
  if (first === undefined || last === undefined) return null;

  const isOneRun = last - first === peaks.length - 1;
  if (!hasPattern(scores) || !isOneRun || peaks.length > MAX_NAMES) return null;
  return `${first * 10 + 1} and ${last * 10 + 10}`;
}
