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
  genresBefore: readonly string[],
): string[] {
  if (genresBefore.length === 0) return [];
  const seen = new Set(genresBefore);
  return yearGenres.filter((name) => !seen.has(name));
}
