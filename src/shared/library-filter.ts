import { yearOf } from "./format-media";
import type { LibraryStatus } from "./library-status";

export const ANY = "all";

/** What a filter reads of a title in the library. */
export type FilterableEntry = {
  status: LibraryStatus;
  media: {
    id: string;
    mediaType: "movie" | "show";
    releaseDate: string | null;
    runtime: number | null;
  };
};

export type LibraryFilter = {
  status: string;
  type: string;
  genre: string;
  decade: string;
  length: string;
};

export type FilterFacet = keyof LibraryFilter;

export type GenresById = Readonly<Record<string, readonly string[]>>;

/** Only a film has a length: a show has one for each episode. */
export const FILM_LENGTHS = [
  { value: "short", label: "under 90 min" },
  { value: "medium", label: "90 to 120 min" },
  { value: "long", label: "over 2 hours" },
] as const;

function filmLength({ mediaType, runtime }: FilterableEntry["media"]): string[] {
  if (mediaType !== "movie" || !runtime) return [];
  if (runtime < 90) return ["short"];
  return [runtime <= 120 ? "medium" : "long"];
}

function decadeOf(releaseDate: string | null): string[] {
  const year = yearOf(releaseDate);
  return year ? [`${year.slice(0, 3)}0s`] : [];
}

/** The values a title has in one facet. */
function valuesOf(entry: FilterableEntry, facet: FilterFacet, genres: GenresById) {
  const { media, status } = entry;
  switch (facet) {
    case "status":
      return [status];
    case "type":
      return [media.mediaType];
    case "genre":
      return genres[media.id] ?? [];
    case "decade":
      return decadeOf(media.releaseDate);
    case "length":
      return filmLength(media);
  }
}

const FACETS: readonly FilterFacet[] = ["status", "type", "genre", "decade", "length"];

/** The titles that pass every facet, or every one but `except`. */
export function filterLibrary<Entry extends FilterableEntry>(
  entries: readonly Entry[],
  filter: LibraryFilter,
  genres: GenresById,
  except?: FilterFacet,
): Entry[] {
  const active = FACETS.filter((facet) => facet !== except && filter[facet] !== ANY);
  return entries.filter((entry) =>
    active.every((facet) => valuesOf(entry, facet, genres).includes(filter[facet])),
  );
}

/** How many titles each value of a facet would show, with the other facets as they are. */
export function countValues(
  entries: readonly FilterableEntry[],
  filter: LibraryFilter,
  genres: GenresById,
  facet: FilterFacet,
): { total: number; counts: Map<string, number> } {
  const reachable = filterLibrary(entries, filter, genres, facet);

  const counts = new Map<string, number>();
  for (const value of reachable.flatMap((entry) => valuesOf(entry, facet, genres))) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  // The value in use stays in its menu when another filter leaves it empty.
  if (filter[facet] !== ANY && !counts.has(filter[facet])) counts.set(filter[facet], 0);

  return { total: reachable.length, counts };
}
