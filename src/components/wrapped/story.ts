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
  MONTHS,
  peakOf,
  plural,
  WEEKDAYS,
} from "./format";

export type StoryFilm = Pick<WrappedTitleStat, "title" | "slug" | "posterPath" | "backdropPath">;
/** `share` is the part of the largest one, from 0 to 1. */
export type StoryColumn = { film: StoryFilm; value: string; share: number };
export type StoryWord = { label: string; value: string; share: number };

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
  | { kind: "year"; year: number; posters: string[] }
  | { kind: "film"; film: StoryFilm }
  | { kind: "columns"; columns: StoryColumn[] }
  | { kind: "words"; words: StoryWord[] }
  | { kind: "person"; profilePath: string | null; films: PersonTitle[]; mirrored: boolean }
  | { kind: "bars"; buckets: WrappedBucket[]; peak: number; unit: string }
  | { kind: "figure"; figure: string }
  | { kind: "finale"; posters: string[] };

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
  title: string;
  caption: string | null;
  scene: StoryScene;
  /** The colour of the whole screen. A slide with a picture is always dark. */
  ground: "dark" | "accent";
  soundtrackHref?: string;
  /** Titles the slide shows, best first. The first one with a soundtrack plays. */
  music?: string[];
  guess?: StoryGuess;
};

const GUESS_OPTIONS = 3;
const COLUMNS = 5;
const WORDS = 5;
const MUSIC_CHOICES = 5;
const MIN_STREAK = 3;
const MIN_CLOCK_SESSIONS = 10;
/** An hour that holds less of a year than this is chance, not a habit. */
const HABIT_SHARE = 0.15;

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

/** The posters that stand for a year: the best rated first, and then the most watched. */
export function yearPostersOf({ favorites, topTitles }: WrappedSummary): string[] {
  const posters = [...favorites, ...topTitles].flatMap(({ posterPath }) => posterPath ?? []);
  return [...new Set(posters)];
}

function filmSlide(
  title: WrappedTitleStat,
  words: Pick<StorySlide, "id" | "title" | "caption">,
): StorySlide {
  return {
    ...words,
    scene: { kind: "film", film: title },
    ground: "dark",
    music: [title.title],
  };
}

function introSlide(wrapped: WrappedSummary): StorySlide {
  const { totalMinutes, totalWatchCount, watchDays, year } = wrapped;
  const fullDays = totalMinutes / 1440;
  const scale =
    fullDays >= 1
      ? `that is ${fullDays.toFixed(1)} full days.`
      : `on ${plural(watchDays, "day")}, in ${plural(totalWatchCount, "sitting")}.`;

  return {
    id: "intro",
    title:
      totalMinutes > 0
        ? `${formatHours(totalMinutes)} on screen`
        : plural(totalWatchCount, "watch", "watches"),
    caption: sentences(scale, againstLastYear(wrapped)),
    scene: { kind: "year", year, posters: yearPostersOf(wrapped) },
    ground: "dark",
    music: wrapped.favorites.slice(0, MUSIC_CHOICES).map(({ title }) => title),
  };
}

function formatSplit({ formatBreakdown }: WrappedSummary): string | null {
  if (formatBreakdown.some(({ watchCount }) => watchCount === 0)) return null;
  const parts = formatBreakdown.map(({ share, label }) => `${formatShare(share)} ${label}`);
  return `${joinNames(parts)}, over the whole year.`;
}

function topTitlesSlide(wrapped: WrappedSummary): StorySlide[] {
  const titles = wrapped.topTitles.filter(({ minutes }) => minutes > 0).slice(0, COLUMNS);
  const [first] = titles;
  if (!first) return [];

  const words = {
    id: "top-titles",
    title: `${first.title} took ${formatHours(first.minutes)}`,
    caption: formatSplit(wrapped),
  };
  if (titles.length === 1) return [filmSlide(first, words)];

  const options = titles.map(({ title, posterPath }) => ({ label: title, image: posterPath }));
  const columns = titles.map((title) => ({
    film: title,
    value: formatHours(title.minutes),
    share: title.minutes / first.minutes,
  }));
  return [
    {
      ...words,
      scene: { kind: "columns", columns },
      ground: "dark",
      music: titles.map(({ title }) => title),
      guess: guessOf("which one took the most of your time?", "poster", options, wrapped.year),
    },
  ];
}

function favoriteSlide({ favorites: [favorite] }: WrappedSummary): StorySlide[] {
  if (!favorite || favorite.score100 === null) return [];
  const search = encodeURIComponent(`${favorite.title} soundtrack`);
  return [
    {
      ...filmSlide(favorite, {
        id: "favorite",
        title: favorite.title,
        caption: `you gave it ${Math.round(favorite.score100)}, the highest of your year.`,
      }),
      soundtrackHref: `https://open.spotify.com/search/${search}`,
    },
  ];
}

function genreSlide({ topGenres, history, year }: WrappedSummary): StorySlide[] {
  const [first] = topGenres;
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
      title: "you kept going back to",
      caption: fresh.length > 0 ? `new to you: ${joinNames(fresh)}.` : null,
      scene: { kind: "words", words },
      ground: "accent",
      guess: guessOf("which genre did you watch most?", "word", options, year),
    },
  ];
}

function personSlide(
  person: WrappedPersonStat,
  words: Pick<StorySlide, "id" | "title">,
  mirrored: boolean,
): StorySlide {
  const { titles: films, profilePath, minutes } = person;
  return {
    ...words,
    caption:
      films.length > 0
        ? `in ${joinNames(films.map(({ title }) => title))}.`
        : `${formatHours(minutes)} of your year.`,
    scene: { kind: "person", profilePath, films, mirrored },
    ground: "dark",
    music: films.map(({ title }) => title),
  };
}

function peopleSlides(wrapped: WrappedSummary): StorySlide[] {
  const [actor] = wrapped.topActors;
  const [director] = wrapped.topDirectors;
  const slides: StorySlide[] = [];

  if (actor) {
    const faces = wrapped.topActors.map(({ name, profilePath }) => ({
      label: name,
      image: profilePath,
    }));
    slides.push({
      ...personSlide(actor, { id: "actors", title: `${actor.name} was in it most` }, false),
      guess: guessOf("whose face did you see most?", "face", faces, wrapped.year),
    });
  }
  if (director) {
    const title = `${director.name} steered your year`;
    slides.push(personSlide(director, { id: "directors", title }, true));
  }
  return slides;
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

function rhythmSlide({ watchDays, shape, moments }: WrappedSummary): StorySlide[] {
  if (watchDays === 0) return [];
  const { weekdays, months } = shape;

  const peak = peakOf(weekdays.map(({ count }) => count));
  const month = MONTHS[peakOf(months.map(({ count }) => count))];
  const hour = usualHour(moments.clock);
  return [
    {
      id: "rhythm",
      title: `${WEEKDAYS[peak]}s were for watching`,
      caption: sentences(hour && `usually around ${hour}.`, `${month} was your busiest month.`),
      scene: { kind: "bars", buckets: weekdays, peak, unit: "days" },
      ground: "accent",
    },
  ];
}

function runSlide({ busiestDay, longestStreak }: WrappedSummary): StorySlide[] {
  const busiest = busiestDay && busiestDay.minutes > 0 ? busiestDay : null;
  const packed =
    busiest && `${formatHours(busiest.minutes)} in ${plural(busiest.watchCount, "sitting")}`;

  if (longestStreak >= MIN_STREAK) {
    return [
      {
        id: "run",
        title: "days in a row",
        caption: busiest
          ? `the busiest day of the year was ${formatDay(busiest.date)}, with ${packed}.`
          : "you watched something on every one of them.",
        scene: { kind: "figure", figure: String(longestStreak) },
        ground: "dark",
      },
    ];
  }
  if (!busiest) return [];
  return [
    {
      id: "run",
      title: `on ${formatDay(busiest.date)}, your busiest day`,
      caption: `in ${plural(busiest.watchCount, "sitting")}.`,
      scene: { kind: "figure", figure: formatHours(busiest.minutes) },
      ground: "dark",
    },
  ];
}

function bookendSlide({ moments: { first, last }, year }: WrappedSummary): StorySlide[] {
  if (!first) return [];
  const latest =
    last &&
    last.title.mediaId !== first.title.mediaId &&
    `the latest is ${last.title.title}, on ${formatDay(last.date)}.`;
  const slide = filmSlide(first.title, {
    id: "first",
    title: `${year} began with ${first.title.title}`,
    caption: sentences(`on ${formatDay(first.date)}.`, latest),
  });
  return [{ ...slide, music: [first.title.title, last?.title.title ?? []].flat() }];
}

function ratingSlide({ shape: { scores, unrated } }: WrappedSummary): StorySlide[] {
  if (!scores.some(({ count }) => count > 0)) return [];

  const peak = peakOf(scores.map(({ count }) => count));
  const top = Number(scores[peak]?.label ?? 0);
  return [
    {
      id: "ratings",
      title: `most of your scores land between ${top - 9} and ${top}`,
      caption: unrated > 0 ? `${plural(unrated, "title")} went unrated.` : null,
      scene: { kind: "bars", buckets: scores, peak, unit: "titles" },
      ground: "accent",
    },
  ];
}

function quirkSlides({ moments }: WrappedSummary): StorySlide[] {
  const { binge, rewatches, hotTake } = moments;
  const [again] = rewatches.titles;
  const slides: StorySlide[] = [];

  if (binge) {
    slides.push(
      filmSlide(binge.title, {
        id: "binge",
        title: `${plural(binge.episodes, "episode")} of ${binge.title.title} in one day`,
        caption: `it was ${formatDay(binge.date)}.`,
      }),
    );
  }
  if (again) {
    const others = rewatches.extraPlays - again.extraPlays;
    slides.push(
      filmSlide(again.title, {
        id: "rewatches",
        title: `you came back to ${again.title.title}`,
        caption: sentences(
          `${plural(again.extraPlays, "rewatch", "rewatches")}.`,
          others > 0 && `${formatNumber(others)} more of other titles.`,
        ),
      }),
    );
  }
  if (hotTake) {
    const [yours, crowd] = [hotTake.yours, hotTake.crowd].map(Math.round);
    slides.push(
      filmSlide(hotTake.title, {
        id: "hot-take",
        title: `you gave ${hotTake.title.title} ${yours}, and the crowd gave it ${crowd}`,
        caption:
          hotTake.gap > 0 ? "you liked it more than most." : "you were harder on it than most.",
      }),
    );
  }
  return slides;
}

function finaleSlide(wrapped: WrappedSummary): StorySlide {
  const { name, line } = archetypeOf(wrapped);
  return {
    id: "archetype",
    title: name,
    caption: `that was you in ${wrapped.year}. ${line}`,
    scene: { kind: "finale", posters: yearPostersOf(wrapped) },
    ground: "accent",
  };
}

// A slide with nothing to say is left out, so a thin year gets a short story.
// Every number sits next to the title or person it belongs to.
export function buildStory(wrapped: WrappedSummary): StorySlide[] {
  if (wrapped.totalWatchCount === 0) return [];
  return [
    introSlide(wrapped),
    ...topTitlesSlide(wrapped),
    ...favoriteSlide(wrapped),
    ...genreSlide(wrapped),
    ...peopleSlides(wrapped),
    ...rhythmSlide(wrapped),
    ...runSlide(wrapped),
    ...bookendSlide(wrapped),
    ...ratingSlide(wrapped),
    ...quirkSlides(wrapped),
    finaleSlide(wrapped),
  ];
}
