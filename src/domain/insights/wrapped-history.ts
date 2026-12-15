import type { WatchHistoryRow } from "@/domain/tracking/watch-history";

export type WrappedHistory = {
  previous: { year: number; minutes: number; watchCount: number } | null;
  newGenres: string[];
};

export function emptyHistory(): WrappedHistory {
  return { previous: null, newGenres: [] };
}

// A genre is new when the user watched a title of it this year and never before.
// With no earlier watches every genre would be new, which says nothing.
export function newGenresOf(
  yearGenres: readonly string[],
  priorRows: readonly Pick<WatchHistoryRow, "mediaId">[],
  genresOf: Map<string, string[]>,
): string[] {
  if (priorRows.length === 0) return [];
  const seen = new Set<string>();
  for (const row of priorRows) {
    for (const name of genresOf.get(row.mediaId) ?? []) seen.add(name);
  }
  return yearGenres.filter((name) => !seen.has(name));
}
