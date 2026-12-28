import type { MediaType } from "@/domain/catalog/media";
import { instantFor } from "@/domain/instant";

type Title = {
  mediaId: string;
  mediaType: MediaType;
  title: string;
  slug: string;
  posterPath: string | null;
};

export type Play = Title & { watchedAt: number; watchedOn: string };
export type Finish = Title & { completedAt: number };

/** One title in one month. It holds days and never a time, since a profile is public. */
export type DiaryEntry = Title & {
  lastDay: string;
  watchCount: number;
  finished: boolean;
};

export type DiaryMonth = {
  /** YYYY-MM */
  month: string;
  entries: DiaryEntry[];
};

type Moment = { at: number; day: string; title: Title; finished: boolean };

const DIARY_ENTRIES = 21;

/** The latest titles by month, with a show's episodes of one month as one entry. */
export function buildDiary(
  plays: Play[],
  finishes: Finish[],
  timeZone: string | null,
  limit = DIARY_ENTRIES,
): DiaryMonth[] {
  const entries = new Map<string, DiaryEntry>();

  for (const moment of latestFirst(plays, finishes, timeZone)) {
    const key = `${monthOf(moment.day)} ${moment.title.mediaId}`;
    const entry = entries.get(key);
    if (entry) addMoment(entry, moment);
    else if (entries.size < limit) entries.set(key, newEntry(moment));
  }

  return byMonth([...entries.values()]);
}

function latestFirst(plays: Play[], finishes: Finish[], timeZone: string | null): Moment[] {
  const watched = plays.map((play) => ({
    at: play.watchedAt,
    day: play.watchedOn,
    title: play,
    finished: false,
  }));
  const finished = finishes.map((finish) => ({
    at: finish.completedAt,
    day: instantFor(finish.completedAt, timeZone).watchedOn,
    title: finish,
    finished: true,
  }));

  return [...watched, ...finished].sort((a, b) => b.at - a.at);
}

function newEntry({ day, title, finished }: Moment): DiaryEntry {
  return {
    mediaId: title.mediaId,
    mediaType: title.mediaType,
    title: title.title,
    slug: title.slug,
    posterPath: title.posterPath,
    lastDay: day,
    watchCount: finished ? 0 : 1,
    finished,
  };
}

function addMoment(entry: DiaryEntry, moment: Moment) {
  if (moment.finished) entry.finished = true;
  else entry.watchCount += 1;
}

function byMonth(entries: DiaryEntry[]): DiaryMonth[] {
  const months = Map.groupBy(entries, (entry) => monthOf(entry.lastDay));
  return [...months].map(([month, entriesOfMonth]) => ({ month, entries: entriesOfMonth }));
}

function monthOf(day: string): string {
  return day.slice(0, 7);
}
