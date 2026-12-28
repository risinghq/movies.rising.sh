import type { WatchHistoryRow } from "@/domain/tracking/watch-history";

type Watched = { title: string; score100: number | null; watchCount: number };

const FAVORITE_LIMIT = 4;
const FAVORITE_MIN_SCORE = 70;

/** The story ends on six posters. The digits of a year take the first four. */
const POSTER_LIMIT = 6;

const isDisliked = ({ score100 }: Watched) => score100 !== null && score100 < FAVORITE_MIN_SCORE;

/** Loved titles, then the unrated, then the disliked. */
function verdictRank(title: Watched): number {
  if (title.score100 === null) return 1;
  return isDisliked(title) ? 2 : 0;
}

function byFavor(a: Watched, b: Watched): number {
  return (
    verdictRank(a) - verdictRank(b) ||
    (b.score100 ?? 0) - (a.score100 ?? 0) ||
    b.watchCount - a.watchCount ||
    a.title.localeCompare(b.title)
  );
}

/** The favorites of a year. An unrated title only fills a place left over. */
export function yearFavorites<T extends Watched>(titles: readonly T[]): T[] {
  return titles
    .filter((title) => !isDisliked(title))
    .sort(byFavor)
    .slice(0, FAVORITE_LIMIT);
}

/** The posters that stand for a year, from the plays of that year. The favorites come first. */
export function yearPosters(
  plays: readonly Pick<WatchHistoryRow, "mediaId" | "title" | "posterPath" | "score100">[],
): string[] {
  const titles = new Map<string, Watched & { posterPath: string }>();

  for (const { mediaId, title, posterPath, score100 } of plays) {
    if (!posterPath) continue;
    const watched = titles.get(mediaId) ?? { title, posterPath, score100, watchCount: 0 };
    watched.watchCount += 1;
    titles.set(mediaId, watched);
  }

  return [...titles.values()]
    .sort(byFavor)
    .slice(0, POSTER_LIMIT)
    .map(({ posterPath }) => posterPath);
}
