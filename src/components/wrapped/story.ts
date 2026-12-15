import type {
  WrappedBucket,
  WrappedPersonStat,
  WrappedSummary,
  WrappedTitleStat,
} from "@/domain/insights/wrapped";
import { formatScore } from "@/domain/rating";
import { formatDay, formatHours, formatNumber, formatShare } from "./format";

export type StoryTone = "violet" | "ember" | "moss" | "coral" | "tide" | "orchid" | "gold";

export type RankingRow = { label: string; value: string; image: string | null };

type StoryVisual =
  | { kind: "histogram"; buckets: WrappedBucket[]; peak: number; unit: string }
  | { kind: "ranking"; rows: RankingRow[]; imageShape: "round" | "poster" }
  | { kind: "poster"; posterPath: string | null; title: string; href: string };

// A slide that starts as a question. `answer` indexes `options`.
export type StoryGuess = {
  question: string;
  options: RankingRow[];
  answer: number;
  imageShape: "round" | "poster";
};

export type StorySlide = {
  id: string;
  tone: StoryTone;
  eyebrow: string;
  title: string;
  caption: string | null;
  visual: StoryVisual | null;
  soundtrackHref?: string;
  // The title whose soundtrack plays while the slide shows.
  musicTitle?: string;
  guess?: StoryGuess;
};

const GUESS_OPTIONS = 3;

// The ranking's leaders as options with the answer placed by the year, so it
// is not always first and the same story reads the same on every visit.
function guessOf(
  question: string,
  rows: RankingRow[],
  imageShape: "round" | "poster",
  year: number,
): StoryGuess | undefined {
  const leaders = rows.slice(0, GUESS_OPTIONS);
  if (leaders.length < GUESS_OPTIONS) return undefined;
  const [answer, ...others] = leaders;
  if (!answer) return undefined;
  const position = year % GUESS_OPTIONS;
  const options = [...others.slice(0, position), answer, ...others.slice(position)];
  return { question, options, answer: position, imageShape };
}

// `pick` is -1 when the viewer skipped the guess, which earns no comment.
export function reactionTo(guess: StoryGuess | undefined, pick: number | null): string | null {
  if (!guess || pick === null || pick < 0) return null;
  return pick === guess.answer ? "You called it." : "Not quite.";
}

function soundtrackHref(title: string): string {
  return `https://open.spotify.com/search/${encodeURIComponent(`${title} soundtrack`)}`;
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MIN_STREAK = 3;
const RANKING_ROWS = 5;
const EVERYWHERE_TITLES = 3;

function peakOf(buckets: { count: number }[]): number {
  let peak = 0;
  buckets.forEach((bucket, index) => {
    if (bucket.count > (buckets[peak]?.count ?? 0)) peak = index;
  });
  return peak;
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function posterVisual(title: WrappedTitleStat): StoryVisual {
  return {
    kind: "poster",
    posterPath: title.posterPath,
    title: title.title,
    href: `/media/${title.slug}`,
  };
}

function againstLastYear(wrapped: WrappedSummary): string | null {
  const { previous } = wrapped.history;
  if (!previous || previous.minutes === 0 || wrapped.totalMinutes === 0) return null;
  const change = (wrapped.totalMinutes - previous.minutes) / previous.minutes;
  const percent = Math.round(Math.abs(change) * 100);
  if (percent === 0) return `About the same as ${previous.year}.`;
  return `${percent}% ${change > 0 ? "more" : "less"} than ${previous.year}.`;
}

function introSlide(wrapped: WrappedSummary): StorySlide {
  const days = wrapped.totalMinutes / 1440;
  const scale =
    days >= 1
      ? `That is ${days.toFixed(1)} full days.`
      : `${plural(wrapped.watchDays, "watch day")} and ${plural(wrapped.totalWatchCount, "session")}.`;
  return {
    id: "intro",
    tone: "violet",
    eyebrow: `${wrapped.year} wrapped`,
    title: `${formatHours(wrapped.totalMinutes)} on screen`,
    caption: [scale, againstLastYear(wrapped)].filter(Boolean).join(" "),
    visual: null,
  };
}

function topTitlesSlide(wrapped: WrappedSummary): StorySlide[] {
  const titles = wrapped.topTitles.filter((title) => title.minutes > 0).slice(0, RANKING_ROWS);
  const [first] = titles;
  if (!first) return [];
  const [movies, shows] = wrapped.formatBreakdown;
  const split =
    movies && shows && movies.watchCount > 0 && shows.watchCount > 0
      ? `${formatShare(movies.share)} movies, ${formatShare(shows.share)} shows.`
      : null;
  const rows = titles.map((title) => ({
    label: title.title,
    value: formatHours(title.minutes),
    image: title.posterPath,
  }));
  return [
    {
      id: "top-titles",
      tone: "ember",
      eyebrow: "most time",
      title: `${first.title} took ${formatHours(first.minutes)}`,
      caption: split,
      visual:
        titles.length > 1 ? { kind: "ranking", imageShape: "poster", rows } : posterVisual(first),
      musicTitle: first.title,
      guess: guessOf("Which title took the most of your time?", rows, "poster", wrapped.year),
    },
  ];
}

function favoriteSlide(wrapped: WrappedSummary): StorySlide[] {
  const [favorite] = wrapped.favorites;
  if (!favorite || favorite.score100 === null) return [];
  return [
    {
      id: "favorite",
      tone: "gold",
      eyebrow: "your favorite",
      title: favorite.title,
      caption: `Rated ${formatScore(favorite.score100, "score100")}. The highest of your year.`,
      visual: posterVisual(favorite),
      soundtrackHref: soundtrackHref(favorite.title),
      musicTitle: favorite.title,
    },
  ];
}

function genreSlide(wrapped: WrappedSummary): StorySlide[] {
  const [first] = wrapped.topGenres;
  if (!first) return [];
  const { newGenres } = wrapped.history;
  const fresh = newGenres.length > 0 ? ` New to you: ${joinNames(newGenres.slice(0, 3))}.` : "";
  const rows = wrapped.topGenres.slice(0, RANKING_ROWS).map((genre) => ({
    label: genre.name,
    value: formatShare(genre.share),
    image: null,
  }));
  return [
    {
      id: "genres",
      tone: "orchid",
      eyebrow: "genres",
      title: `${first.name} kept pulling you back`,
      caption: `${formatShare(first.share)} of your time.${fresh}`,
      visual: { kind: "ranking", imageShape: "round", rows },
      guess: guessOf("Which genre did you watch most?", rows, "round", wrapped.year),
    },
  ];
}

function peopleRows(people: WrappedPersonStat[]): RankingRow[] {
  return people.slice(0, RANKING_ROWS).map((person) => ({
    label: person.name,
    value: plural(person.titleCount, "title"),
    image: person.profilePath,
  }));
}

function inTitles(person: WrappedPersonStat): string {
  return person.titles.length > 0
    ? `In ${joinNames(person.titles)}.`
    : `${formatHours(person.minutes)} of your year.`;
}

function peopleSlides(wrapped: WrappedSummary): StorySlide[] {
  const slides: StorySlide[] = [];
  const [actor] = wrapped.topActors;
  if (actor) {
    const rows = peopleRows(wrapped.topActors);
    slides.push({
      id: "actors",
      tone: "coral",
      eyebrow: "the faces",
      title:
        actor.titleCount >= EVERYWHERE_TITLES
          ? `${actor.name} was everywhere`
          : `${actor.name} showed up most`,
      caption: inTitles(actor),
      visual: { kind: "ranking", imageShape: "round", rows },
      guess: guessOf("Whose face did you see most?", rows, "round", wrapped.year),
    });
  }
  const [director] = wrapped.topDirectors;
  if (director) {
    slides.push({
      id: "directors",
      tone: "moss",
      eyebrow: "behind the camera",
      title: `${director.name} steered your year`,
      caption: inTitles(director),
      visual: { kind: "ranking", imageShape: "round", rows: peopleRows(wrapped.topDirectors) },
    });
  }
  return slides;
}

const MIN_CLOCK_SESSIONS = 10;
const NIGHT_HOURS = 5;
const NIGHT_OWL_SHARE = 0.35;
const MARATHON_EPISODES = 5;
const REWATCHER_PLAYS = 3;
const STREAKER_DAYS = 14;
const CRITIC_GAP = 10;
const CINEPHILE_SHARE = 0.75;

function hourName(hour: number): string {
  return `${hour % 12 === 0 ? 12 : hour % 12} ${hour < 12 ? "am" : "pm"}`;
}

function nightShare(clock: number[]): number {
  const total = clock.reduce((sum, count) => sum + count, 0);
  if (total < MIN_CLOCK_SESSIONS) return 0;
  const night = clock.slice(0, NIGHT_HOURS).reduce((sum, count) => sum + count, 0);
  return night / total;
}

function rhythmSlide(wrapped: WrappedSummary): StorySlide[] {
  if (wrapped.watchDays === 0) return [];
  const { weekdays, months } = wrapped.shape;
  const { clock } = wrapped.moments;
  const weekday = peakOf(weekdays);
  const month = peakOf(months);
  const hasClock = clock.reduce((sum, count) => sum + count, 0) >= MIN_CLOCK_SESSIONS;
  const at = hasClock ? `, around ${hourName(peakOf(clock.map((count) => ({ count }))))}` : "";
  return [
    {
      id: "rhythm",
      tone: "tide",
      eyebrow: "your week",
      title: `${WEEKDAYS[weekday]}s${at}`,
      caption: `${plural(weekdays[weekday]?.count ?? 0, "day")} of watching on ${WEEKDAYS[weekday]}s. ${MONTHS[month]} was your busiest month.`,
      visual: { kind: "histogram", buckets: weekdays, peak: weekday, unit: "days" },
    },
  ];
}

function runSlide(wrapped: WrappedSummary): StorySlide[] {
  const { busiestDay, longestStreak } = wrapped;
  const busiest =
    busiestDay && busiestDay.minutes > 0
      ? `Busiest day: ${formatDay(busiestDay.date)}, ${formatHours(busiestDay.minutes)} across ${plural(busiestDay.watchCount, "session")}.`
      : null;
  if (longestStreak >= MIN_STREAK) {
    return [
      {
        id: "run",
        tone: "ember",
        eyebrow: "longest streak",
        title: `${longestStreak} days in a row`,
        caption: busiest ?? "You watched something every one of them.",
        visual: null,
      },
    ];
  }
  if (!busiestDay || busiestDay.minutes === 0) return [];
  return [
    {
      id: "run",
      tone: "coral",
      eyebrow: "busiest day",
      title: formatDay(busiestDay.date),
      caption: `${formatHours(busiestDay.minutes)} across ${plural(busiestDay.watchCount, "session")}.`,
      visual: null,
    },
  ];
}

function bookendSlide(wrapped: WrappedSummary): StorySlide[] {
  const { first, last } = wrapped.moments;
  if (!first) return [];
  const latest =
    last && last.title.mediaId !== first.title.mediaId
      ? `Latest: ${last.title.title}, ${formatDay(last.date)}.`
      : "The first thing you logged.";
  return [
    {
      id: "first",
      tone: "moss",
      eyebrow: `your year began ${formatDay(first.date)}`,
      title: first.title.title,
      caption: latest,
      visual: posterVisual(first.title),
      musicTitle: first.title.title,
    },
  ];
}

function ratingSlide(wrapped: WrappedSummary): StorySlide[] {
  const { scores, unrated } = wrapped.shape;
  if (!scores.some((bucket) => bucket.count > 0)) return [];
  const peak = peakOf(scores);
  const top = Number(scores[peak]?.label ?? 0);
  return [
    {
      id: "ratings",
      tone: "violet",
      eyebrow: "how you rate",
      title: `Most of your ratings land in the ${top - 9}s`,
      caption: unrated > 0 ? `${plural(unrated, "title")} went unrated.` : null,
      visual: { kind: "histogram", buckets: scores, peak, unit: "titles" },
    },
  ];
}

type Archetype = { id: string; name: string; line: string };

// First rule that fits wins, so the order is the order of how distinctive a trait is.
function archetypeOf(wrapped: WrappedSummary): Archetype {
  const { moments } = wrapped;
  const movies = wrapped.formatBreakdown.find((format) => format.mediaType === "movie");
  if (nightShare(moments.clock) >= NIGHT_OWL_SHARE) {
    return {
      id: "night-owl",
      name: "The Night Owl",
      line: "Most of your watching starts after midnight.",
    };
  }
  if ((moments.binge?.episodes ?? 0) >= MARATHON_EPISODES) {
    return {
      id: "marathoner",
      name: "The Marathoner",
      line: "When a show hooks you, the day is gone.",
    };
  }
  if (moments.rewatches.extraPlays >= REWATCHER_PLAYS) {
    return { id: "rewatcher", name: "The Rewatcher", line: "You go back to what you love." };
  }
  if (wrapped.longestStreak >= STREAKER_DAYS) {
    return { id: "streaker", name: "The Streaker", line: "You showed up, day after day." };
  }
  if (moments.hotTake || Math.abs(moments.tasteGap ?? 0) >= CRITIC_GAP) {
    return { id: "critic", name: "The Critic", line: "You trust your own score over the crowd's." };
  }
  if ((movies?.share ?? 0) >= CINEPHILE_SHARE) {
    return { id: "cinephile", name: "The Cinephile", line: "Movies are your thing." };
  }
  return {
    id: "steady",
    name: "The Steady Viewer",
    line: "A little, often. That is a habit worth having.",
  };
}

function quirkSlides(wrapped: WrappedSummary): StorySlide[] {
  const { moments } = wrapped;
  const slides: StorySlide[] = [];
  if (moments.binge) {
    slides.push({
      id: "binge",
      tone: "coral",
      eyebrow: "biggest binge",
      title: `${plural(moments.binge.episodes, "episode")} of ${moments.binge.title.title}`,
      caption: `On ${formatDay(moments.binge.date)}, in one day.`,
      visual: posterVisual(moments.binge.title),
      musicTitle: moments.binge.title.title,
    });
  }
  if (moments.rewatches.extraPlays > 0) {
    const [top] = moments.rewatches.titles;
    slides.push({
      id: "rewatches",
      tone: "ember",
      eyebrow: "again",
      title: `${plural(moments.rewatches.extraPlays, "rewatch", "rewatches")}`,
      caption: top ? `${top.title.title} came back most.` : null,
      visual: top ? posterVisual(top.title) : null,
      musicTitle: top?.title.title,
    });
  }
  if (moments.hotTake) {
    const { title, yours, crowd } = moments.hotTake;
    slides.push({
      id: "hot-take",
      tone: "coral",
      eyebrow: "hot take",
      title: title.title,
      caption: `You gave it ${formatScore(yours, "score100")}, the crowd ${formatScore(crowd, "score100")}. ${
        yours > crowd ? "You liked it more than most." : "You were harder on it than most."
      }`,
      visual: posterVisual(title),
      musicTitle: title.title,
    });
  }
  return slides;
}

function archetypeSlide(wrapped: WrappedSummary): StorySlide {
  const archetype = archetypeOf(wrapped);
  return {
    id: "archetype",
    tone: "gold",
    eyebrow: `${wrapped.year} you are`,
    title: archetype.name,
    caption: archetype.line,
    visual: null,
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
    archetypeSlide(wrapped),
  ];
}
