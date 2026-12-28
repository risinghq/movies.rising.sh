import type { FilmographyView } from "@/shared/types/metadata";

export type FilmographySectionView = { department: string; items: FilmographyView[] };

export type FilmographyFilter = {
  seen: "all" | "seen";
  type: "all" | "movie" | "show";
  genre: string;
};

export const NO_FILTER: FilmographyFilter = { seen: "all", type: "all", genre: "" };

/** Reads a filter from an address. What it does not know filters nothing. */
export function parseFilmographyFilter(raw: Partial<Record<string, string>>): FilmographyFilter {
  const { seen, type, genre = "" } = raw;
  return {
    seen: seen === "seen" ? "seen" : "all",
    type: type === "movie" || type === "show" ? type : "all",
    genre,
  };
}

/** How many cards of a department show before the reader scrolls. */
export const FIRST_BATCH = 24;

type GenreCount = { genre: string; count: number };

// One title counts once even when the person acted in it and directed it.
function uniqueTitles(sections: FilmographySectionView[]): FilmographyView[] {
  const bySlug = new Map<string, FilmographyView>();
  for (const item of sections.flatMap((s) => s.items)) {
    if (!bySlug.has(item.slug)) bySlug.set(item.slug, item);
  }
  return [...bySlug.values()];
}

/** Genres across a person's titles, most frequent first; ties keep name order. */
export function genreTally(sections: FilmographySectionView[]): GenreCount[] {
  const counts = new Map<string, number>();
  for (const item of uniqueTitles(sections)) {
    for (const genre of item.genres) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  }
  return [...counts]
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre));
}

/** The genres that define a career: the top three that each cover at least a
 * fifth of the titles in the person's main department, which the loader puts
 * first. A long tail of one-off genres says nothing, and a writer's cameos in
 * documentaries are not their work. */
export function signatureGenres(sections: FilmographySectionView[]): string[] {
  const main = sections[0];
  if (!main) return [];
  const total = main.items.length;
  return genreTally([main])
    .filter((g) => g.count * 5 >= total)
    .slice(0, 3)
    .map((g) => g.genre);
}

function matches(item: FilmographyView, filter: FilmographyFilter): boolean {
  if (filter.seen === "seen" && !item.seen) return false;
  if (filter.type !== "all" && item.mediaType !== filter.type) return false;
  return !filter.genre || item.genres.includes(filter.genre);
}

export function filterFilmography(
  sections: FilmographySectionView[],
  filter: FilmographyFilter,
): FilmographySectionView[] {
  return sections
    .map((s) => ({ ...s, items: s.items.filter((item) => matches(item, filter)) }))
    .filter((s) => s.items.length > 0);
}
