import { findMediaByTmdbIds, toMediaId, type MediaRecord } from "@/domain/catalog/media";
import { movieStatuses } from "@/domain/tracking/library-entries";
import { CURATED_LISTS, type CuratedList, type CuratedTitle } from "@/shared/curated-lists";
import type { LibraryStatus } from "@/shared/library-status";
import { slugify } from "@/shared/slug";
import type { MediaSearchCandidate } from "@/shared/tracking";

type ListTitle = MediaSearchCandidate & {
  quote: string | null;
  status: LibraryStatus | null;
};

const mediaIdOf = (title: CuratedTitle) => toMediaId("movie", title.tmdbId);

async function statusesFor(
  userId: string | null,
  titles: readonly CuratedTitle[],
): Promise<Map<string, LibraryStatus>> {
  return userId ? movieStatuses(userId, titles.map(mediaIdOf)) : new Map();
}

// A title the catalogue does not hold yet is not stored here: a page view
// writes nothing, and opening or logging the title stores it.
export async function listTitles(list: CuratedList, userId: string | null): Promise<ListTitle[]> {
  const [cached, statuses] = await Promise.all([
    findMediaByTmdbIds(list.titles.map(({ tmdbId }) => ({ mediaType: "movie", tmdbId }))),
    statusesFor(userId, list.titles),
  ]);
  const rows = new Map(cached.map((row) => [row.id, row]));

  return list.titles.map((title) => ({
    mediaType: "movie",
    tmdbId: title.tmdbId,
    title: title.title,
    releaseDate: title.releaseDate,
    quote: title.quote ?? null,
    status: statuses.get(mediaIdOf(title)) ?? null,
    ...catalogFields(title, rows.get(mediaIdOf(title))),
  }));
}

function catalogFields(title: CuratedTitle, row: MediaRecord | undefined) {
  if (!row) {
    return {
      slug: slugify(title.title, title.tmdbId),
      posterPath: title.posterPath,
      voteAverage: null,
      cachedMediaId: null,
    };
  }
  return {
    slug: row.slug,
    posterPath: row.posterPath ?? title.posterPath,
    voteAverage: row.voteAverage,
    cachedMediaId: row.id,
  };
}

export async function listSummaries(userId: string | null) {
  const statuses = await statusesFor(
    userId,
    CURATED_LISTS.flatMap((list) => list.titles),
  );
  return CURATED_LISTS.map((list) => ({
    slug: list.slug,
    name: list.name,
    sourceName: list.source.name,
    posterPaths: list.titles.slice(0, 4).map((title) => title.posterPath),
    titleCount: list.titles.length,
    seenCount: list.titles.filter((title) => statuses.get(mediaIdOf(title)) === "completed").length,
  }));
}
