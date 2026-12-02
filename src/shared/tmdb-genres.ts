// TMDB's movie and TV genre lists by id. A person's credits carry only ids, and
// the catalog's genres table holds just the titles stored so far. TV's combined
// genres split into their movie halves, so "action" matches a film and a show.
// TV Movie is a format, not a genre, and maps to nothing.
const GENRES: Record<number, readonly string[]> = {
  28: ["action"],
  12: ["adventure"],
  16: ["animation"],
  35: ["comedy"],
  80: ["crime"],
  99: ["documentary"],
  18: ["drama"],
  10751: ["family"],
  14: ["fantasy"],
  36: ["history"],
  27: ["horror"],
  10402: ["music"],
  9648: ["mystery"],
  10749: ["romance"],
  878: ["sci-fi"],
  53: ["thriller"],
  10752: ["war"],
  37: ["western"],
  10759: ["action", "adventure"],
  10762: ["kids"],
  10763: ["news"],
  10764: ["reality"],
  10765: ["sci-fi", "fantasy"],
  10766: ["soap"],
  10767: ["talk"],
  10768: ["war", "politics"],
};

export function genreNames(ids: readonly number[]): string[] {
  return [...new Set(ids.flatMap((id) => GENRES[id] ?? []))];
}
