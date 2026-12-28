import { castByMedia, crewByMedia, type CastRow, type CrewRow } from "@/domain/catalog/credits";
import { genresByMedia } from "@/domain/catalog/metadata";
import { episodeRuntimesByMedia, type EpisodeRuntime } from "@/domain/catalog/episodes";
import {
  listWatchHistory,
  listWatchYears,
  type WatchHistoryRow,
} from "@/domain/tracking/watch-history";
import type { MediaType } from "@/domain/catalog/media";
import { resolveWrappedYear } from "@/domain/recaps";
import { emptyHistory, newGenresOf, type WrappedHistory } from "./wrapped-history";
import {
  buildMoments,
  emptyMoments,
  type WrappedMoments,
  type WrappedPlay,
} from "./wrapped-moments";

const ACTOR_LIMIT_PER_TITLE = 5;
const DIRECTOR_LIMIT_PER_TITLE = 2;
const CREW_LIMIT_PER_TITLE = 4;
const TOP_TITLE_LIMIT = 5;
const FAVORITE_LIMIT = 4;
const FAVORITE_MIN_SCORE = 70;
const TOP_GENRE_LIMIT = 6;
const TOP_PERSON_LIMIT = 5;
const PERSON_TITLE_LIMIT = 3;

const DIRECTOR_JOBS = ["Director", "Creator"] as const;
const CREW_JOBS = [
  "Writer",
  "Screenplay",
  "Story",
  "Original Music Composer",
  "Director of Photography",
  "Editor",
  "Executive Producer",
  "Producer",
] as const;

type WrappedCredit = {
  personId: string;
  name: string;
  slug: string;
  profilePath: string | null;
  subtitle: string | null;
};

type WrappedGenreAccumulator = {
  name: string;
  minutes: number;
  watchCount: number;
};

type WrappedPersonAccumulator = {
  personId: string;
  name: string;
  slug: string;
  profilePath: string | null;
  minutes: number;
  watchCount: number;
  minutesByMedia: Map<string, number>;
  subtitleCounts: Map<string, number>;
};

type WrappedFormatAccumulator = {
  mediaType: MediaType;
  label: string;
  minutes: number;
  watchCount: number;
};

type EpisodeRuntimeIndex = Map<
  string,
  {
    byEpisode: Map<string, number>;
    averageRuntime: number;
  }
>;

function episodeKey(seasonNumber: number, episodeNumber: number): string {
  return `${seasonNumber}:${episodeNumber}`;
}

export type WrappedTitleStat = {
  mediaId: string;
  mediaType: MediaType;
  title: string;
  slug: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  minutes: number;
  watchCount: number;
  score100: number | null;
};

type WrappedGenreStat = {
  name: string;
  minutes: number;
  watchCount: number;
  titleCount: number;
  meanScore: number | null;
  share: number;
};

// `count` is titles for scores and decades, and watch days for weekdays and months.
export type WrappedBucket = { label: string; count: number; minutes: number };

export type WrappedShape = {
  // Ten buckets of ten points; `unrated` titles are counted apart.
  scores: WrappedBucket[];
  unrated: number;
  decades: WrappedBucket[];
  weekdays: WrappedBucket[];
  months: WrappedBucket[];
};

export type PersonTitle = Pick<WrappedTitleStat, "mediaId" | "title" | "posterPath">;

export type WrappedPersonStat = {
  personId: string;
  name: string;
  slug: string;
  profilePath: string | null;
  minutes: number;
  watchCount: number;
  titleCount: number;
  // The person's titles with the most watch time, at most PERSON_TITLE_LIMIT.
  titles: PersonTitle[];
  subtitle: string | null;
};

type WrappedFormatStat = {
  mediaType: MediaType;
  label: string;
  minutes: number;
  watchCount: number;
  share: number;
};

type WrappedDayStat = {
  date: string;
  minutes: number;
  watchCount: number;
};

export type WrappedSummary = {
  year: number;
  totalMinutes: number;
  totalWatchCount: number;
  watchDays: number;
  longestStreak: number;
  busiestDay: WrappedDayStat | null;
  formatBreakdown: WrappedFormatStat[];
  topTitles: WrappedTitleStat[];
  favorites: WrappedTitleStat[];
  shape: WrappedShape;
  topGenres: WrappedGenreStat[];
  topActors: WrappedPersonStat[];
  topDirectors: WrappedPersonStat[];
  topCrew: WrappedPersonStat[];
  moments: WrappedMoments;
  history: WrappedHistory;
};

type WrappedBuildInput = {
  watchRows: WatchHistoryRow[];
  episodeRows: EpisodeRuntime[];
  genresByMedia: Map<string, string[]>;
  castRows: CastRow[];
  crewRows: CrewRow[];
  personLimit?: number;
};

// `watchedOn` is already a local calendar day (YYYY-MM-DD), so a year is a plain
// half-open string range; no timezone math is needed for the window itself.
export function wrappedYearWindow(year: number): { since: string; until: string } {
  return { since: `${year}-01-01`, until: `${year + 1}-01-01` };
}

function emptyWrappedSummary(year: number): WrappedSummary {
  return {
    year,
    totalMinutes: 0,
    totalWatchCount: 0,
    watchDays: 0,
    longestStreak: 0,
    busiestDay: null,
    formatBreakdown: [
      { mediaType: "movie", label: "movies", minutes: 0, watchCount: 0, share: 0 },
      { mediaType: "show", label: "shows", minutes: 0, watchCount: 0, share: 0 },
    ],
    topTitles: [],
    favorites: [],
    shape: buildShape([], new Map()),
    topGenres: [],
    topActors: [],
    topDirectors: [],
    topCrew: [],
    moments: emptyMoments(),
    history: emptyHistory(),
  };
}

function numberDesc(a: number | null, b: number | null): number {
  return (b ?? -1) - (a ?? -1);
}

function numberAsc(a: number | null, b: number | null): number {
  return (a ?? Number.MAX_SAFE_INTEGER) - (b ?? Number.MAX_SAFE_INTEGER);
}

function textAsc(a: string, b: string): number {
  return a.localeCompare(b);
}

type Comparator<T> = (a: T, b: T) => number;

function compareBy<T>(...comparators: Comparator<T>[]): Comparator<T> {
  return (a, b) => {
    for (const compare of comparators) {
      const rank = compare(a, b);
      if (rank !== 0) return rank;
    }
    return 0;
  };
}

// Bucket rows by a derived key, preserving encounter order within each bucket.
function groupBy<T, K>(rows: Iterable<T>, key: (row: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const row of rows) {
    const k = key(row);
    const list = groups.get(k) ?? [];
    list.push(row);
    groups.set(k, list);
  }
  return groups;
}

// A bucket's share of the whole. Watch time is the natural denominator; a library
// with no runtime data anywhere falls back to watch counts so bars still render.
function shareOf(
  totalMinutes: number,
  totalWatchCount: number,
  minutes: number,
  watchCount: number,
) {
  const useMinutes = totalMinutes > 0;
  const denominator = useMinutes ? totalMinutes : totalWatchCount;
  if (denominator === 0) return 0;
  return (useMinutes ? minutes : watchCount) / denominator;
}

function buildEpisodeRuntimeIndex(rows: EpisodeRuntime[]): EpisodeRuntimeIndex {
  const index: EpisodeRuntimeIndex = new Map();

  for (const [mediaId, group] of groupBy(rows, (row) => row.mediaId)) {
    const byEpisode = new Map<string, number>();
    for (const row of group) {
      if (row.runtime !== null) {
        byEpisode.set(episodeKey(row.seasonNumber, row.episodeNumber), row.runtime);
      }
    }
    const known = [...byEpisode.values()];
    const averageRuntime =
      known.length > 0 ? known.reduce((sum, runtime) => sum + runtime, 0) / known.length : 0;
    index.set(mediaId, { byEpisode, averageRuntime });
  }

  return index;
}

// Resolve an episode watch to its real runtime by (season, episode) identity,
// falling back to the show's average when that episode's runtime is unknown.
function watchMinutes(row: WatchHistoryRow, episodeRuntimeIndex: EpisodeRuntimeIndex): number {
  if (row.mediaType === "movie") {
    return row.runtime ?? 0;
  }

  const indexed = episodeRuntimeIndex.get(row.mediaId);
  if (!indexed) {
    return row.runtime ?? 0;
  }

  if (row.seasonNumber === null || row.episodeNumber === null) {
    return indexed.averageRuntime;
  }

  return (
    indexed.byEpisode.get(episodeKey(row.seasonNumber, row.episodeNumber)) ?? indexed.averageRuntime
  );
}

function longestStreak(days: Iterable<string>): number {
  const ordered = [...days].sort();
  let best = 0;
  let current = 0;
  let previous: number | null = null;

  for (const day of ordered) {
    const now = Date.parse(`${day}T00:00:00Z`);
    if (previous !== null && now - previous === 86_400_000) {
      current += 1;
    } else {
      current = 1;
    }

    best = Math.max(best, current);
    previous = now;
  }

  return best;
}

const compareCast = compareBy<CastRow>(
  (a, b) => numberDesc(a.episodeCount, b.episodeCount),
  (a, b) => numberAsc(a.billingOrder, b.billingOrder),
  (a, b) => textAsc(a.name, b.name),
);

function indexCastRows(rows: CastRow[]): Map<string, WrappedCredit[]> {
  return new Map(
    [...groupBy(rows, (row) => row.mediaId)].map(([mediaId, credits]) => [
      mediaId,
      [...credits]
        .sort(compareCast)
        .slice(0, ACTOR_LIMIT_PER_TITLE)
        .map((credit) => ({
          personId: credit.personId,
          name: credit.name,
          slug: credit.slug,
          profilePath: credit.profilePath,
          subtitle: null,
        })),
    ]),
  );
}

// Job priority (lower index = preferred) drives both which job represents a
// person and the within-title ordering, so one comparator serves both.
function compareCrew(priority: Map<string, number>): Comparator<CrewRow> {
  return compareBy(
    (a, b) => numberAsc(priority.get(a.job) ?? null, priority.get(b.job) ?? null),
    (a, b) => numberDesc(a.episodeCount, b.episodeCount),
    (a, b) => textAsc(a.name, b.name),
  );
}

function indexCrewRows(
  rows: CrewRow[],
  jobs: readonly string[],
  limitPerTitle: number,
): Map<string, WrappedCredit[]> {
  const priority = new Map(jobs.map((job, index) => [job, index]));
  const compare = compareCrew(priority);

  // One row per (media, person): keep the highest-priority job they hold.
  const deduped = new Map<string, CrewRow>();
  for (const row of rows) {
    if (!priority.has(row.job)) continue;
    const key = `${row.mediaId}:${row.personId}`;
    const current = deduped.get(key);
    if (!current || compare(row, current) < 0) deduped.set(key, row);
  }

  return new Map(
    [...groupBy(deduped.values(), (row) => row.mediaId)].map(([mediaId, credits]) => [
      mediaId,
      [...credits]
        .sort(compare)
        .slice(0, limitPerTitle)
        .map((credit) => ({
          personId: credit.personId,
          name: credit.name,
          slug: credit.slug,
          profilePath: credit.profilePath,
          subtitle: credit.job.toLowerCase(),
        })),
    ]),
  );
}

function addGenres(
  stats: Map<string, WrappedGenreAccumulator>,
  names: string[],
  minutes: number,
): void {
  if (names.length === 0) return;

  const sharedMinutes = minutes / names.length;
  for (const name of names) {
    const current = stats.get(name) ?? { name, minutes: 0, watchCount: 0 };
    current.minutes += sharedMinutes;
    current.watchCount += 1;
    stats.set(name, current);
  }
}

function addPeople(
  stats: Map<string, WrappedPersonAccumulator>,
  credits: WrappedCredit[],
  mediaId: string,
  minutes: number,
): void {
  if (credits.length === 0) return;

  const sharedMinutes = minutes / credits.length;
  for (const credit of credits) {
    const current = stats.get(credit.personId) ?? {
      personId: credit.personId,
      name: credit.name,
      slug: credit.slug,
      profilePath: credit.profilePath,
      minutes: 0,
      watchCount: 0,
      minutesByMedia: new Map<string, number>(),
      subtitleCounts: new Map<string, number>(),
    };

    current.minutes += sharedMinutes;
    current.watchCount += 1;
    current.minutesByMedia.set(mediaId, (current.minutesByMedia.get(mediaId) ?? 0) + minutes);

    if (credit.subtitle) {
      current.subtitleCounts.set(
        credit.subtitle,
        (current.subtitleCounts.get(credit.subtitle) ?? 0) + 1,
      );
    }

    stats.set(credit.personId, current);
  }
}

function favoriteSubtitle(subtitles: Map<string, number>): string | null {
  let best: string | null = null;
  let bestCount = -1;

  for (const [subtitle, count] of subtitles) {
    if (
      count > bestCount ||
      (count === bestCount && best !== null && textAsc(subtitle, best) < 0)
    ) {
      best = subtitle;
      bestCount = count;
    }
  }

  return best;
}

const compareTitles = compareBy<WrappedTitleStat>(
  (a, b) => numberDesc(a.minutes, b.minutes),
  (a, b) => numberDesc(a.watchCount, b.watchCount),
  (a, b) => numberDesc(a.score100, b.score100),
  (a, b) => textAsc(a.title, b.title),
);

function finalizeTitles(values: Iterable<WrappedTitleStat>): WrappedTitleStat[] {
  return [...values].sort(compareTitles).slice(0, TOP_TITLE_LIMIT);
}

const compareFavorites = compareBy<WrappedTitleStat>(
  (a, b) => numberDesc(a.score100, b.score100),
  compareTitles,
);

// Loved titles first, by score. Unrated titles carry no verdict, so they only
// fill the slots left over; a title rated below the floor never appears.
function finalizeFavorites(values: WrappedTitleStat[]): WrappedTitleStat[] {
  const loved = values
    .filter((title) => title.score100 !== null && title.score100 >= FAVORITE_MIN_SCORE)
    .sort(compareFavorites);
  const unrated = values.filter((title) => title.score100 === null).sort(compareTitles);
  return [...loved, ...unrated].slice(0, FAVORITE_LIMIT);
}

const compareGenres = compareBy<WrappedGenreAccumulator>(
  (a, b) => numberDesc(a.minutes, b.minutes),
  (a, b) => numberDesc(a.watchCount, b.watchCount),
  (a, b) => textAsc(a.name, b.name),
);

function finalizeGenres(
  values: Iterable<WrappedGenreAccumulator>,
  titles: WrappedTitleStat[],
  genresOf: Map<string, string[]>,
  totalMinutes: number,
  totalWatchCount: number,
): WrappedGenreStat[] {
  const perGenre = new Map<string, { titles: number; scores: number[] }>();
  for (const title of titles) {
    for (const name of genresOf.get(title.mediaId) ?? []) {
      const current = perGenre.get(name) ?? { titles: 0, scores: [] };
      current.titles += 1;
      if (title.score100 !== null) current.scores.push(title.score100);
      perGenre.set(name, current);
    }
  }

  return [...values]
    .sort(compareGenres)
    .slice(0, TOP_GENRE_LIMIT)
    .map((genre) => {
      const seen = perGenre.get(genre.name);
      const scores = seen?.scores ?? [];
      return {
        ...genre,
        titleCount: seen?.titles ?? 0,
        meanScore:
          scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null,
        share: shareOf(totalMinutes, totalWatchCount, genre.minutes, genre.watchCount),
      };
    });
}

const WEEKDAY_LABELS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const MONTH_LABELS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
] as const;

function buildShape(
  titles: WrappedTitleStat[],
  dayStats: Map<string, WrappedDayStat>,
): WrappedShape {
  const scores: WrappedBucket[] = Array.from({ length: 10 }, (_, i) => ({
    label: String((i + 1) * 10),
    count: 0,
    minutes: 0,
  }));
  let unrated = 0;
  const decades = new Map<number, WrappedBucket>();

  for (const title of titles) {
    if (title.score100 === null) {
      unrated += 1;
    } else {
      const bucket = scores[Math.min(9, Math.max(0, Math.ceil(title.score100 / 10) - 1))]!;
      bucket.count += 1;
      bucket.minutes += title.minutes;
    }

    const year = title.releaseDate ? Number(title.releaseDate.slice(0, 4)) : NaN;
    if (Number.isInteger(year)) {
      const decade = Math.floor(year / 10) * 10;
      const bucket = decades.get(decade) ?? { label: `${decade}s`, count: 0, minutes: 0 };
      bucket.count += 1;
      bucket.minutes += title.minutes;
      decades.set(decade, bucket);
    }
  }

  const weekdays: WrappedBucket[] = WEEKDAY_LABELS.map((label) => ({
    label,
    count: 0,
    minutes: 0,
  }));
  const months: WrappedBucket[] = MONTH_LABELS.map((label) => ({ label, count: 0, minutes: 0 }));
  for (const day of dayStats.values()) {
    const date = new Date(`${day.date}T00:00:00Z`);
    const weekday = weekdays[(date.getUTCDay() + 6) % 7]!;
    weekday.count += 1;
    weekday.minutes += day.minutes;
    const month = months[date.getUTCMonth()]!;
    month.count += 1;
    month.minutes += day.minutes;
  }

  return {
    scores,
    unrated,
    decades: [...decades.entries()].sort(([a], [b]) => a - b).map(([, bucket]) => bucket),
    weekdays,
    months,
  };
}

const comparePeople = compareBy<WrappedPersonAccumulator>(
  (a, b) => numberDesc(a.minutes, b.minutes),
  (a, b) => numberDesc(a.watchCount, b.watchCount),
  (a, b) => numberDesc(a.minutesByMedia.size, b.minutesByMedia.size),
  (a, b) => textAsc(a.name, b.name),
);

function personTitles(
  person: WrappedPersonAccumulator,
  titles: Map<string, WrappedTitleStat>,
): PersonTitle[] {
  return [...person.minutesByMedia]
    .sort(([, a], [, b]) => b - a)
    .slice(0, PERSON_TITLE_LIMIT)
    .flatMap(([mediaId]) => {
      const title = titles.get(mediaId);
      return title ? [{ mediaId, title: title.title, posterPath: title.posterPath }] : [];
    });
}

function finalizePeople(
  values: Iterable<WrappedPersonAccumulator>,
  limit: number,
  titles: Map<string, WrappedTitleStat>,
): WrappedPersonStat[] {
  return [...values]
    .sort(comparePeople)
    .slice(0, limit)
    .map((person) => ({
      personId: person.personId,
      name: person.name,
      slug: person.slug,
      profilePath: person.profilePath,
      minutes: person.minutes,
      watchCount: person.watchCount,
      titleCount: person.minutesByMedia.size,
      titles: personTitles(person, titles),
      subtitle: favoriteSubtitle(person.subtitleCounts),
    }));
}

const compareDays = compareBy<WrappedDayStat>(
  (a, b) => numberDesc(a.minutes, b.minutes),
  (a, b) => numberDesc(a.watchCount, b.watchCount),
  (a, b) => textAsc(b.date, a.date), // ties go to the later date
);

export function buildWrappedSummary(input: WrappedBuildInput, year: number): WrappedSummary {
  if (input.watchRows.length === 0) {
    return emptyWrappedSummary(year);
  }

  const summary = emptyWrappedSummary(year);
  const episodeRuntimeIndex = buildEpisodeRuntimeIndex(input.episodeRows);
  const genresOf = input.genresByMedia;
  const actorsByMedia = indexCastRows(input.castRows);
  const directorsByMedia = indexCrewRows(input.crewRows, DIRECTOR_JOBS, DIRECTOR_LIMIT_PER_TITLE);
  const crewByMedia = indexCrewRows(input.crewRows, CREW_JOBS, CREW_LIMIT_PER_TITLE);

  const titleStats = new Map<string, WrappedTitleStat>();
  const genreStats = new Map<string, WrappedGenreAccumulator>();
  const actorStats = new Map<string, WrappedPersonAccumulator>();
  const directorStats = new Map<string, WrappedPersonAccumulator>();
  const crewStats = new Map<string, WrappedPersonAccumulator>();
  const days = new Set<string>();
  const dayStats = new Map<string, WrappedDayStat>();
  const formatStats = new Map<MediaType, WrappedFormatAccumulator>([
    ["movie", { mediaType: "movie", label: "movies", minutes: 0, watchCount: 0 }],
    ["show", { mediaType: "show", label: "shows", minutes: 0, watchCount: 0 }],
  ]);

  const plays: WrappedPlay[] = [];
  for (const row of input.watchRows) {
    const minutes = watchMinutes(row, episodeRuntimeIndex);
    plays.push({ row, minutes });

    summary.totalMinutes += minutes;
    summary.totalWatchCount += 1;
    days.add(row.watchedOn);

    const format = formatStats.get(row.mediaType)!;
    format.minutes += minutes;
    format.watchCount += 1;

    const day = dayStats.get(row.watchedOn) ?? { date: row.watchedOn, minutes: 0, watchCount: 0 };
    day.minutes += minutes;
    day.watchCount += 1;
    dayStats.set(row.watchedOn, day);

    const title = titleStats.get(row.mediaId) ?? {
      mediaId: row.mediaId,
      mediaType: row.mediaType,
      title: row.title,
      slug: row.slug,
      posterPath: row.posterPath,
      backdropPath: row.backdropPath,
      releaseDate: row.releaseDate,
      minutes: 0,
      watchCount: 0,
      score100: row.score100,
    };
    title.minutes += minutes;
    title.watchCount += 1;
    titleStats.set(row.mediaId, title);

    addGenres(genreStats, genresOf.get(row.mediaId) ?? [], minutes);
    addPeople(actorStats, actorsByMedia.get(row.mediaId) ?? [], row.mediaId, minutes);
    addPeople(directorStats, directorsByMedia.get(row.mediaId) ?? [], row.mediaId, minutes);
    addPeople(crewStats, crewByMedia.get(row.mediaId) ?? [], row.mediaId, minutes);
  }

  summary.watchDays = days.size;
  summary.longestStreak = longestStreak(days);
  summary.busiestDay = [...dayStats.values()].sort(compareDays)[0] ?? null;

  summary.formatBreakdown = [...formatStats.values()].map((format) => ({
    ...format,
    share: shareOf(
      summary.totalMinutes,
      summary.totalWatchCount,
      format.minutes,
      format.watchCount,
    ),
  }));
  summary.topTitles = finalizeTitles(titleStats.values());
  summary.favorites = finalizeFavorites([...titleStats.values()]);
  summary.shape = buildShape([...titleStats.values()], dayStats);
  summary.topGenres = finalizeGenres(
    genreStats.values(),
    [...titleStats.values()],
    genresOf,
    summary.totalMinutes,
    summary.totalWatchCount,
  );
  const personLimit = input.personLimit ?? TOP_PERSON_LIMIT;
  summary.topActors = finalizePeople(actorStats.values(), personLimit, titleStats);
  summary.topDirectors = finalizePeople(directorStats.values(), personLimit, titleStats);
  summary.topCrew = finalizePeople(crewStats.values(), personLimit, titleStats);
  summary.moments = buildMoments(plays, titleStats);

  return summary;
}

export async function getWrappedSummary(
  userId: string,
  opts: { year?: number; today?: Date; timeZone?: string | null; personLimit?: number } = {},
): Promise<WrappedSummary> {
  const today = opts.today ?? new Date();
  const year = opts.year ?? resolveWrappedYear(today, opts.timeZone ?? null);
  const { since, until } = wrappedYearWindow(year);

  const watchRows = await listWatchHistory(userId, { since, until });
  if (watchRows.length === 0) {
    return emptyWrappedSummary(year);
  }

  const mediaIds = [...new Set(watchRows.map((row) => row.mediaId))];
  const [genresOf, castRows, crewRows, episodeRows] = await Promise.all([
    genresByMedia(mediaIds),
    castByMedia(mediaIds),
    crewByMedia(mediaIds),
    episodeRuntimesByMedia(mediaIds),
  ]);

  const summary = buildWrappedSummary(
    {
      watchRows,
      genresByMedia: genresOf,
      castRows,
      crewRows,
      episodeRows,
      personLimit: opts.personLimit,
    },
    year,
  );
  summary.history = await loadHistory(userId, summary, since);
  return summary;
}

async function loadHistory(
  userId: string,
  summary: WrappedSummary,
  since: string,
): Promise<WrappedHistory> {
  const priorRows = await listWatchHistory(userId, { until: since });
  if (priorRows.length === 0) return emptyHistory();

  const priorIds = [...new Set(priorRows.map((row) => row.mediaId))];
  const [priorGenres, priorEpisodes] = await Promise.all([
    genresByMedia(priorIds),
    episodeRuntimesByMedia(priorIds),
  ]);

  const previousYear = summary.year - 1;
  const { since: previousSince } = wrappedYearWindow(previousYear);
  const previous = buildWrappedSummary(
    {
      watchRows: priorRows.filter((row) => row.watchedOn >= previousSince),
      genresByMedia: new Map(),
      castRows: [],
      crewRows: [],
      episodeRows: priorEpisodes,
    },
    previousYear,
  );

  return {
    previous:
      previous.totalWatchCount > 0
        ? {
            year: previousYear,
            minutes: previous.totalMinutes,
            watchCount: previous.totalWatchCount,
          }
        : null,
    newGenres: newGenresOf(
      summary.topGenres.map((genre) => genre.name),
      priorRows,
      priorGenres,
    ),
  };
}

export async function wrappedYearsForUser(userId: string): Promise<number[]> {
  return listWatchYears(userId);
}
