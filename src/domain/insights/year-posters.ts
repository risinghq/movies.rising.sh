import type { WatchHistoryRow } from "@/domain/tracking/watch-history";

type PosterRow = Pick<WatchHistoryRow, "mediaId" | "posterPath" | "score100" | "watchedOn">;

/** A year is written in its posters, one for each of its four digits. */
const DIGITS = 4;

/** The posters of a year's best rated titles, and then of its most watched. */
export function yearPosters(history: readonly PosterRow[], year: number): string[] {
  const titles = new Map<string, { posterPath: string; score: number; plays: number }>();

  for (const { mediaId, posterPath, score100, watchedOn } of history) {
    if (!posterPath || !watchedOn.startsWith(`${year}-`)) continue;
    const title = titles.get(mediaId) ?? { posterPath, score: score100 ?? 0, plays: 0 };
    title.plays += 1;
    titles.set(mediaId, title);
  }

  return [...titles.values()]
    .sort((a, b) => b.score - a.score || b.plays - a.plays)
    .slice(0, DIGITS)
    .map(({ posterPath }) => posterPath);
}
