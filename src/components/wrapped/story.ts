import type {
  PersonTitle,
  WrappedBucket,
  WrappedPersonStat,
  WrappedSummary,
  WrappedTitleStat,
} from "@/domain/insights/wrapped";
import { archetypeOf } from "./archetype";
import {
  againstLastYear,
  formatDay,
  formatHours,
  formatNumber,
  formatShare,
  joinNames,
  peakOf,
  plural,
  type Unit,
} from "./format";
import { leadingGenre } from "./leading-genre";
import { busiestMonths, busiestWeekdays, busiestWeekdaysInShort, hasPattern } from "./peaks";

export type StoryFilm = Pick<WrappedTitleStat, "title" | "slug" | "posterPath" | "backdropPath">;
/** `share` is the part of the largest one, from 0 to 1. */
export type StoryColumn = { film: StoryFilm; value: string; share: number };
export type StoryWord = { label: string; value: string; share: number };
/** A number the count passes on its way up, and what it earns there. */
export type StoryStop = { at: number; cheer: string };
export type StoryRank = { film: StoryFilm; score: number };
export type StoryRow = { label: string; value: string };

/** The smallest word keeps this part of the largest one, so it can be read. */
const SMALLEST_WORD = 0.3;

export function wordScale({ share }: StoryWord): number {
  return SMALLEST_WORD + (1 - SMALLEST_WORD) * share;
}

/** "sci-fi & fantasy" in two lines, for a screen too narrow to hold it large in one. */
export function wordLines({ label }: StoryWord): string[] {
  return label.split(/(?<!&) /);
}

/** What fills the screen behind or beside the words of a slide. */
export type StoryScene =
  | { kind: "cover"; year: number; posters: string[] }
  | { kind: "figure"; figure: number; stops: StoryStop[] }
  | { kind: "film"; film: StoryFilm }
  | { kind: "columns"; columns: StoryColumn[] }
  | { kind: "words"; words: StoryWord[] }
  | { kind: "person"; profilePath: string | null; films: PersonTitle[]; mirrored: boolean }
  | { kind: "bars"; buckets: WrappedBucket[]; unit: Unit }
  | { kind: "podium"; ranks: StoryRank[]; wall: string[] }
  | { kind: "posters"; posters: string[] }
  | { kind: "recap"; year: number; posters: string[]; rows: StoryRow[] };

/** When a slide shows its title, when its detail, and when all of it is told, in ms. */
type StoryBeats = { reveal: number; detail: number; end: number };

const BEATS: Record<StoryScene["kind"], StoryBeats> = {
  cover: { reveal: 0, detail: 0, end: 0 },
  figure: { reveal: 900, detail: 3400, end: 4200 },
  film: { reveal: 1300, detail: 2400, end: 3200 },
  columns: { reveal: 700, detail: 1600, end: 2400 },
  words: { reveal: 500, detail: 1900, end: 2600 },
  person: { reveal: 1300, detail: 2400, end: 3200 },
  bars: { reveal: 1600, detail: 2400, end: 3200 },
  podium: { reveal: 0, detail: 4300, end: 5400 },
  posters: { reveal: 1500, detail: 2500, end: 3300 },
  recap: { reveal: 0, detail: 500, end: 1800 },
};

export function beatsOf({ scene }: StorySlide): StoryBeats {
  return BEATS[scene.kind];
}

type GuessOption = { label: string; image: string | null };

/** A slide that starts as a question. `answer` indexes `options`. */
export type StoryGuess = {
  question: string;
  options: GuessOption[];
  answer: number;
  show: "poster" | "face" | "word";
};

export type StorySlide = {
  id: string;
  /** The set-up. It stands alone for a moment, and the title answers it. */
  lead: string | null;
  title: string;
  caption: string | null;
  scene: StoryScene;
  /** The colour of the whole screen. A slide with a picture is always dark. */
  ground: "dark" | "blue" | "rose" | "gold" | "violet";
  /** Titles the slide shows, best first. The first one with a soundtrack plays. */
  music?: string[];
  guess?: StoryGuess;
};

const GUESS_OPTIONS = 3;
const COLUMNS = 5;
const WORDS = 5;
const PODIUM = 3;
const POSTERS = 6;
const MUSIC_CHOICES = 5;
const MIN_STREAK = 3;
const MIN_CLOCK_SESSIONS = 10;
/** An hour that holds less of a year than this is chance, not a habit. */
const HABIT_SHARE = 0.15;
/** Below this many hours a count of minutes says more. */
const MIN_HOURS = 10;

const MOST_STOPS = 3;
const HOUR_STOPS: StoryStop[] = [
  { at: 10, cheer: "a warm-up" },
  { at: 50, cheer: "a habit" },
  { at: 100, cheer: "a second job" },
  { at: 250, cheer: "a calling" },
  { at: 1000, cheer: "a life's work" },
];

// The leaders as options, with the answer placed by the year, so it is not always first and the
// same story reads the same on every visit.
function guessOf(
  question: string,
  show: StoryGuess["show"],
  ranked: GuessOption[],
  year: number,
): StoryGuess | undefined {
  const [answer, ...others] = ranked.slice(0, GUESS_OPTIONS);
  if (!answer || others.length < GUESS_OPTIONS - 1) return undefined;

  const position = year % GUESS_OPTIONS;
  const options = [...others.slice(0, position), answer, ...others.slice(position)];
  return { question, options, answer: position, show };
}

/** `pick` is -1 when the viewer skipped the guess, which earns no comment. */
export function reactionTo(guess: StoryGuess | undefined, pick: number | null): string | null {
  if (!guess || pick === null || pick < 0) return null;
  return pick === guess.answer ? "you called it." : "not quite.";
}

function sentences(...parts: (string | null | undefined | false)[]): string | null {
  return parts.filter(Boolean).join(" ") || null;
}

function filmSlide(
  title: WrappedTitleStat,
  words: Pick<StorySlide, "id" | "lead" | "caption">,
): StorySlide {
  return {
    ...words,
    title: title.title,
    scene: { kind: "film", film: title },
    ground: "dark",
    music: [title.title],
  };
}

function coverSlide({ year, posters }: WrappedSummary, name: string): StorySlide {
  return {
    id: "cover",
    lead: null,
    title: `${name}'s year on screen`,
    caption: null,
    scene: { kind: "cover", year, posters },
    ground: "dark",
  };
}

function timeFigure(minutes: number): { figure: number; unit: string } {
  const hours = Math.round(minutes / 60);
  return hours >= MIN_HOURS
    ? { figure: hours, unit: "hours" }
    : { figure: minutes, unit: minutes === 1 ? "minute" : "minutes" };
}

function inFullDays(minutes: number): string | null {
  const days = Math.round((minutes / 1440) * 10) / 10;
  if (days < 1) return null;
  return `that is ${plural(days, "full day")}.`;
}

function hoursSlide(wrapped: WrappedSummary): StorySlide {
  const { totalMinutes, totalWatchCount, watchDays } = wrapped;
  const words = { id: "hours", lead: "somebody kept count.", ground: "blue" } as const;

  if (totalMinutes === 0) {
    return {
      ...words,
      title: totalWatchCount === 1 ? "watch" : "watches",
      caption: `on ${plural(watchDays, "day")}.`,
      scene: { kind: "figure", figure: totalWatchCount, stops: [] },
    };
  }

  const { figure, unit } = timeFigure(totalMinutes);
  const passed = unit === "hours" ? HOUR_STOPS.filter(({ at }) => at < figure) : [];
  const scale =
    inFullDays(totalMinutes) ??
    `on ${plural(watchDays, "day")}, in ${plural(totalWatchCount, "sitting")}.`;
  return {
    ...words,
    title: `${unit} on screen`,
    caption: sentences(scale, againstLastYear(wrapped)),
    scene: { kind: "figure", figure, stops: passed.slice(-MOST_STOPS) },
  };
}

function firstSlide({ moments: { first } }: WrappedSummary): StorySlide[] {
  if (!first) return [];
  return [
    filmSlide(first.title, {
      id: "first",
      lead: `on ${formatDay(first.date)}, it began with`,
      caption: null,
    }),
  ];
}

// With one title there is nothing to compare, and the slide before this one showed it.
function topTitlesSlide(wrapped: WrappedSummary): StorySlide[] {
  const titles = wrapped.topTitles.filter(({ minutes }) => minutes > 0).slice(0, COLUMNS);
  const [first] = titles;
  if (!first || titles.length === 1) return [];

  const options = titles.map(({ title, posterPath }) => ({ label: title, image: posterPath }));
  const columns = titles.map((title) => ({
    film: title,
    value: formatHours(title.minutes),
    share: title.minutes / first.minutes,
  }));
  return [
    {
      id: "top-titles",
      lead: "most of the time went to",
      title: first.title,
      caption: null,
      scene: { kind: "columns", columns },
      ground: "dark",
      music: titles.map(({ title }) => title),
      guess: guessOf("which one took the most time?", "poster", options, wrapped.year),
    },
  ];
}

function bingeSlide({ moments: { binge } }: WrappedSummary): StorySlide[] {
  if (!binge) return [];
  return [
    {
      ...filmSlide(binge.title, {
        id: "binge",
        lead: `${formatDay(binge.date)} was a long day.`,
        caption: null,
      }),
      title: `${plural(binge.episodes, "episode")} of ${binge.title.title}`,
    },
  ];
}

function runSlide({ busiestDay, longestStreak, watchDays }: WrappedSummary): StorySlide[] {
  const busiest = busiestDay && busiestDay.minutes > 0 ? busiestDay : null;

  if (longestStreak >= MIN_STREAK) {
    return [
      {
        id: "run",
        lead: "then it became a routine.",
        title: "days in a row",
        caption: busiest
          ? `the longest was ${formatDay(busiest.date)}, with ${formatHours(busiest.minutes)}.`
          : null,
        scene: { kind: "figure", figure: longestStreak, stops: [] },
        ground: "violet",
      },
    ];
  }
  if (!busiest || busiest.watchCount === 1 || watchDays === 1) return [];

  const { figure, unit } = timeFigure(busiest.minutes);
  return [
    {
      id: "run",
      lead: `${formatDay(busiest.date)} was a long day.`,
      title: `${unit} on screen`,
      caption: `in ${plural(busiest.watchCount, "sitting")}.`,
      scene: { kind: "figure", figure, stops: [] },
      ground: "violet",
    },
  ];
}

function genreSlide(wrapped: WrappedSummary): StorySlide[] {
  const { topGenres, history, year } = wrapped;
  const first = leadingGenre(wrapped);
  if (!first) return [];

  const words = topGenres.slice(0, WORDS).map(({ name, share }) => ({
    label: name.toLowerCase(),
    value: formatShare(share),
    share: first.share > 0 ? share / first.share : 0,
  }));
  const options = words.map(({ label }) => ({ label, image: null }));
  const fresh = history.newGenres.slice(0, 3).map((name) => name.toLowerCase());
  return [
    {
      id: "genres",
      lead: null,
      title: "it always came back to",
      caption: fresh.length > 0 ? `new this year: ${joinNames(fresh)}.` : null,
      scene: { kind: "words", words },
      ground: "rose",
      guess: guessOf("which genre came up most?", "word", options, year),
    },
  ];
}

function hourName(hour: number): string {
  return `${hour % 12 === 0 ? 12 : hour % 12} ${hour < 12 ? "am" : "pm"}`;
}

function usualHour(clock: readonly number[]): string | null {
  const sessions = clock.reduce((sum, count) => sum + count, 0);
  const peak = peakOf(clock);
  const isHabit = sessions >= MIN_CLOCK_SESSIONS && (clock[peak] ?? 0) / sessions >= HABIT_SHARE;
  return isHabit ? hourName(peak) : null;
}

function rhythmSlide({ shape, moments }: WrappedSummary): StorySlide[] {
  const { weekdays, months } = shape;
  const days = busiestWeekdays(weekdays);
  const isEveryDay = weekdays.every(({ count }) => count > 0);
  if (!hasPattern(weekdays) || (!days && !isEveryDay)) return [];

  const hour = usualHour(moments.clock);
  return [
    {
      id: "rhythm",
      lead: days ? "some days are made for it." : "no day was safe.",
      title: `${days ?? "all days"} were for watching`,
      caption: sentences(
        hour && `usually around ${hour}.`,
        hasPattern(months) && `${busiestMonths(months, "the")}.`,
      ),
      scene: { kind: "bars", buckets: weekdays, unit: ["day", "days"] },
      ground: "gold",
    },
  ];
}

function rewatchSlide({ moments: { rewatches } }: WrappedSummary): StorySlide[] {
  const [again] = rewatches.titles;
  if (!again) return [];

  const others = rewatches.extraPlays - again.extraPlays;
  return [
    filmSlide(again.title, {
      id: "rewatches",
      lead: "once was not enough for",
      caption: sentences(
        `${plural(again.extraPlays, "rewatch", "rewatches")}.`,
        others > 0 && `${formatNumber(others)} more of other titles.`,
      ),
    }),
  ];
}

function personSlide(
  person: WrappedPersonStat,
  words: Pick<StorySlide, "id" | "lead">,
  mirrored: boolean,
): StorySlide {
  const { titles: films, profilePath, titleCount, name } = person;
  return {
    ...words,
    title: name,
    caption: `in ${plural(titleCount, "title")}.`,
    scene: { kind: "person", profilePath, films, mirrored },
    ground: "dark",
    music: films.map(({ title }) => title),
  };
}

/** The people of a single long show say nothing about the year. */
function returning(people: WrappedPersonStat[]): WrappedPersonStat[] {
  return people.filter(({ titleCount }) => titleCount > 1);
}

function peopleSlides(wrapped: WrappedSummary): StorySlide[] {
  const actors = returning(wrapped.topActors);
  const [actor] = actors;
  const [director] = returning(wrapped.topDirectors);
  const slides: StorySlide[] = [];

  if (actor) {
    const faces = actors.map(({ name, profilePath }) => ({
      label: name,
      image: profilePath,
    }));
    slides.push({
      ...personSlide(actor, { id: "actors", lead: "one face kept showing up." }, false),
      guess: guessOf("whose face came up most?", "face", faces, wrapped.year),
    });
  }
  if (director) {
    const lead = "the one behind the camera was";
    slides.push(personSlide(director, { id: "directors", lead }, true));
  }
  return slides;
}

function hotTakeSlide({ moments: { hotTake } }: WrappedSummary, name: string): StorySlide[] {
  if (!hotTake) return [];
  const [yours, crowd] = [hotTake.yours, hotTake.crowd].map(Math.round);
  return [
    filmSlide(hotTake.title, {
      id: "hot-take",
      lead: "one against the crowd, over",
      caption: `the crowd gave it ${crowd}. ${name} gave it ${yours}.`,
    }),
  ];
}

function favoritesSlide({ favorites, posters }: WrappedSummary): StorySlide[] {
  const ranks = favorites.flatMap((film) =>
    film.score100 === null ? [] : [{ film, score: Math.round(film.score100) }],
  );
  const [best] = ranks;
  if (!best) return [];

  if (ranks.length < PODIUM) {
    const words = { id: "favorites", lead: "nothing scored higher than" };
    const caption = `${best.score} out of 100.`;
    return [filmSlide(best.film, { ...words, caption })];
  }
  return [
    {
      id: "favorites",
      lead: null,
      title: "the three that stayed",
      caption: null,
      scene: { kind: "podium", ranks: ranks.slice(0, PODIUM), wall: posters },
      ground: "dark",
      music: ranks.slice(0, MUSIC_CHOICES).map(({ film }) => film.title),
    },
  ];
}

function archetypeSlide(wrapped: WrappedSummary): StorySlide[] {
  const archetype = archetypeOf(wrapped);
  if (!archetype) return [];
  return [
    {
      id: "archetype",
      lead: "so who watches like that?",
      title: archetype.name,
      caption: archetype.line,
      scene: { kind: "posters", posters: wrapped.posters.slice(0, POSTERS) },
      ground: "violet",
    },
  ];
}

function recapRows(wrapped: WrappedSummary): StoryRow[] {
  const { totalMinutes, totalWatchCount, topActors, topDirectors, shape } = wrapped;
  const favorite = wrapped.favorites.find(({ score100 }) => score100 !== null);
  const rows: [label: string, value: string | null | undefined][] = [
    ["on screen", totalMinutes > 0 ? formatHours(totalMinutes) : null],
    ["watched", plural(totalWatchCount, "time")],
    ["favorite", favorite?.title],
    ["genre", leadingGenre(wrapped)?.name.toLowerCase()],
    ["face", returning(topActors)[0]?.name],
    ["director", returning(topDirectors)[0]?.name],
    ["mostly on", busiestWeekdaysInShort(shape.weekdays)],
    ["kind", archetypeOf(wrapped)?.name],
  ];
  return rows.flatMap(([label, value]) => (value ? [{ label, value }] : []));
}

function recapSlide(wrapped: WrappedSummary): StorySlide {
  const { year, posters } = wrapped;
  return {
    id: "recap",
    lead: null,
    title: "that was",
    caption: null,
    scene: { kind: "recap", year, posters, rows: recapRows(wrapped) },
    ground: "dark",
  };
}

// A slide with nothing to say is left out, so a thin year gets a short story.
// A slide comes before any other that would give its answer away: the binge is often the title
// that took the most time.
export function buildStory(wrapped: WrappedSummary, name: string): StorySlide[] {
  if (wrapped.totalWatchCount === 0) return [];
  const binge = bingeSlide(wrapped);
  return [
    coverSlide(wrapped, name),
    hoursSlide(wrapped),
    ...firstSlide(wrapped),
    ...topTitlesSlide(wrapped),
    ...(binge.length > 0 ? binge : runSlide(wrapped)),
    ...genreSlide(wrapped),
    ...rhythmSlide(wrapped),
    ...rewatchSlide(wrapped),
    ...peopleSlides(wrapped),
    ...hotTakeSlide(wrapped, name),
    ...favoritesSlide(wrapped),
    ...archetypeSlide(wrapped),
    recapSlide(wrapped),
  ];
}
