const numberFormat = new Intl.NumberFormat("en-US");

export function formatCount(n: number, one: string, many: string): string {
  return `${numberFormat.format(n)} ${n === 1 ? one : many}`;
}

const SKIPPED: Record<string, [string, string]> = {
  episode_rating: ["episode rating", "episode ratings"],
  season_rating: ["season rating", "season ratings"],
  episode_listed: ["listed episode", "listed episodes"],
  no_tmdb_id: ["title not on TMDB", "titles not on TMDB"],
  no_match: ["title not found on TMDB", "titles not found on TMDB"],
  list_truncated: ["list cut short", "lists cut short"],
};

export function skippedLabel(reason: string, n: number): string {
  const [one, many] = SKIPPED[reason] ?? ["other item", "other items"];
  return formatCount(n, one, many);
}

const SOURCE_NAMES: Record<string, string> = {
  trakt: "Trakt",
  tmdb: "TMDB",
  anilist: "AniList",
  letterboxd: "Letterboxd",
  imdb: "IMDb",
};

export function sourceName(source: string): string {
  return SOURCE_NAMES[source] ?? source;
}
