import type { WatchHistoryRow } from "@/domain/tracking/watch-history";
import type { WrappedTitleStat } from "./wrapped";

// Titles with fewer public votes have no stable crowd score to disagree with.
const CROWD_MIN_VOTES = 200;
const HOT_TAKE_MIN_GAP = 15;
const TASTE_GAP_MIN_TITLES = 5;
const BINGE_MIN_EPISODES = 3;
const MIN_RATED_FOR_LOWEST = 3;

export type WrappedPlay = { row: WatchHistoryRow; minutes: number };

type WrappedMoment = { title: WrappedTitleStat; date: string };

type WrappedRewatch = { title: WrappedTitleStat; extraPlays: number };

type WrappedBinge = {
  title: WrappedTitleStat;
  date: string;
  episodes: number;
  minutes: number;
};

// `gap` is your score minus the crowd's, both out of 100.
type WrappedHotTake = { title: WrappedTitleStat; yours: number; crowd: number; gap: number };

export type WrappedMoments = {
  first: WrappedMoment | null;
  last: WrappedMoment | null;
  longestMovie: WrappedTitleStat | null;
  binge: WrappedBinge | null;
  rewatches: { extraPlays: number; titles: WrappedRewatch[] };
  hotTake: WrappedHotTake | null;
  // Average of `gap` over rated titles with a stable crowd score; null when too few.
  tasteGap: number | null;
  lowest: WrappedTitleStat | null;
  // Watch sessions per local hour of day, index 0..23. A session is one
  // (day, hour) cell, so a season marked watched in one minute counts once.
  clock: number[];
};

export function emptyMoments(): WrappedMoments {
  return {
    first: null,
    last: null,
    longestMovie: null,
    binge: null,
    rewatches: { extraPlays: 0, titles: [] },
    hotTake: null,
    tasteGap: null,
    lowest: null,
    clock: Array.from({ length: 24 }, () => 0),
  };
}

function localHour(row: WatchHistoryRow): number {
  const local = new Date(row.watchedAt + row.utcOffsetMinutes * 60_000);
  return local.getUTCHours();
}

function unitKey(row: WatchHistoryRow): string {
  return `${row.mediaId}:${row.seasonNumber ?? ""}:${row.episodeNumber ?? ""}`;
}

function firstAndLast(
  plays: WrappedPlay[],
  titles: Map<string, WrappedTitleStat>,
): Pick<WrappedMoments, "first" | "last"> {
  const ordered = [...plays].sort((a, b) => a.row.watchedAt - b.row.watchedAt);
  const toMoment = (play: WrappedPlay | undefined): WrappedMoment | null => {
    const title = play && titles.get(play.row.mediaId);
    return play && title ? { title, date: play.row.watchedOn } : null;
  };
  return { first: toMoment(ordered[0]), last: toMoment(ordered[ordered.length - 1]) };
}

function rewatches(
  plays: WrappedPlay[],
  titles: Map<string, WrappedTitleStat>,
): WrappedMoments["rewatches"] {
  const perUnit = new Map<string, { mediaId: string; count: number }>();
  for (const { row } of plays) {
    const unit = perUnit.get(unitKey(row)) ?? { mediaId: row.mediaId, count: 0 };
    unit.count += 1;
    perUnit.set(unitKey(row), unit);
  }

  const extraByTitle = new Map<string, number>();
  for (const { mediaId, count } of perUnit.values()) {
    if (count > 1) extraByTitle.set(mediaId, (extraByTitle.get(mediaId) ?? 0) + count - 1);
  }

  const ranked = [...extraByTitle]
    .flatMap(([mediaId, extraPlays]) => {
      const title = titles.get(mediaId);
      return title ? [{ title, extraPlays }] : [];
    })
    .sort((a, b) => b.extraPlays - a.extraPlays || a.title.title.localeCompare(b.title.title));

  return { extraPlays: ranked.reduce((sum, item) => sum + item.extraPlays, 0), titles: ranked };
}

function biggestBinge(
  plays: WrappedPlay[],
  titles: Map<string, WrappedTitleStat>,
): WrappedBinge | null {
  const sittings = new Map<
    string,
    { mediaId: string; date: string; episodes: number; minutes: number }
  >();
  for (const { row, minutes } of plays) {
    if (row.mediaType !== "show") continue;
    const key = `${row.mediaId}:${row.watchedOn}`;
    const sitting = sittings.get(key) ?? {
      mediaId: row.mediaId,
      date: row.watchedOn,
      episodes: 0,
      minutes: 0,
    };
    sitting.episodes += 1;
    sitting.minutes += minutes;
    sittings.set(key, sitting);
  }

  const best = [...sittings.values()]
    .filter((sitting) => sitting.episodes >= BINGE_MIN_EPISODES)
    .sort(
      (a, b) => b.episodes - a.episodes || b.minutes - a.minutes || b.date.localeCompare(a.date),
    )[0];
  const title = best && titles.get(best.mediaId);
  return best && title
    ? { title, date: best.date, episodes: best.episodes, minutes: best.minutes }
    : null;
}

function hasStableCrowd(row: WatchHistoryRow): row is WatchHistoryRow & { voteAverage: number } {
  return !!row.voteAverage && (row.voteCount ?? 0) >= CROWD_MIN_VOTES;
}

function crowdGaps(plays: WrappedPlay[], titles: Map<string, WrappedTitleStat>): WrappedHotTake[] {
  const seen = new Set<string>();
  const gaps: WrappedHotTake[] = [];
  for (const { row } of plays) {
    if (seen.has(row.mediaId)) continue;
    seen.add(row.mediaId);
    const title = titles.get(row.mediaId);
    if (!title || title.score100 === null || !hasStableCrowd(row)) continue;
    const crowd = Math.round(row.voteAverage * 10);
    gaps.push({ title, yours: title.score100, crowd, gap: title.score100 - crowd });
  }
  return gaps;
}

function taste(
  plays: WrappedPlay[],
  titles: Map<string, WrappedTitleStat>,
): Pick<WrappedMoments, "hotTake" | "tasteGap"> {
  const gaps = crowdGaps(plays, titles);
  const hotTake =
    [...gaps].sort(
      (a, b) => Math.abs(b.gap) - Math.abs(a.gap) || a.title.title.localeCompare(b.title.title),
    )[0] ?? null;
  const mean =
    gaps.length >= TASTE_GAP_MIN_TITLES
      ? gaps.reduce((sum, item) => sum + item.gap, 0) / gaps.length
      : null;

  return {
    hotTake: hotTake && Math.abs(hotTake.gap) >= HOT_TAKE_MIN_GAP ? hotTake : null,
    tasteGap: mean === null ? null : Math.round(mean),
  };
}

function lowestRated(titles: Map<string, WrappedTitleStat>): WrappedTitleStat | null {
  const rated = [...titles.values()].filter((title) => title.score100 !== null);
  if (rated.length < MIN_RATED_FOR_LOWEST) return null;
  return (
    rated.sort(
      (a, b) => (a.score100 ?? 0) - (b.score100 ?? 0) || a.title.localeCompare(b.title),
    )[0] ?? null
  );
}

function clockSessions(plays: WrappedPlay[]): number[] {
  const cells = new Set<string>();
  const clock = emptyMoments().clock;
  for (const { row } of plays) {
    // An imported play carries a stamped time, not the hour the viewer pressed play.
    if (row.importId !== null) continue;
    const hour = localHour(row);
    const cell = `${row.watchedOn}:${hour}`;
    if (cells.has(cell)) continue;
    cells.add(cell);
    clock[hour] = (clock[hour] ?? 0) + 1;
  }
  return clock;
}

function longestMovie(titles: Map<string, WrappedTitleStat>, plays: WrappedPlay[]) {
  const runtimeOf = new Map<string, number>();
  for (const { row } of plays) {
    if (row.mediaType === "movie" && row.runtime) runtimeOf.set(row.mediaId, row.runtime);
  }
  const best = [...runtimeOf].sort(([, a], [, b]) => b - a)[0];
  return (best && titles.get(best[0])) ?? null;
}

export function buildMoments(
  plays: WrappedPlay[],
  titles: Map<string, WrappedTitleStat>,
): WrappedMoments {
  if (plays.length === 0) return emptyMoments();
  return {
    ...firstAndLast(plays, titles),
    longestMovie: longestMovie(titles, plays),
    binge: biggestBinge(plays, titles),
    rewatches: rewatches(plays, titles),
    ...taste(plays, titles),
    lowest: lowestRated(titles),
    clock: clockSessions(plays),
  };
}
