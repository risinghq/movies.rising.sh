import { dayText } from "./dates";

// `date` is a calendar day, YYYY-MM-DD. A `Date` would read it as UTC midnight,
// which is the previous year for January 1 west of UTC.
export function yearOf(date: string | null | undefined): string | null {
  return date?.match(/^\d{4}/)?.[0] ?? null;
}

export function runtimeText(runtime: number | null | undefined): string | null {
  return runtime ? `${runtime} min` : null;
}

export function episodeSummary(
  seasonCount: number | null | undefined,
  episodeCount: number | null | undefined,
): string | null {
  const parts: string[] = [];
  if (seasonCount) parts.push(`${seasonCount} season${seasonCount === 1 ? "" : "s"}`);
  if (episodeCount) parts.push(`${episodeCount} episode${episodeCount === 1 ? "" : "s"}`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function airedText(
  start: string | null | undefined,
  end: string | null | undefined,
  isShow: boolean,
): string | null {
  if (!start) return null;
  if (isShow && end && end !== start) return `${dayText(start)} → ${dayText(end)}`;
  return dayText(start);
}
