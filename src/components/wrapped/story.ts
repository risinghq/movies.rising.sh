import type {
  WrappedBucket,
  WrappedPersonStat,
  WrappedSummary,
  WrappedTitleStat,
} from "@/domain/insights/wrapped";
import { formatScore } from "@/domain/rating";
import { formatDay, formatHours, formatNumber, formatShare } from "./format";

export type StoryTone = "violet" | "ember" | "moss" | "coral" | "tide" | "orchid" | "gold";

type StoryVisual =
  | { kind: "histogram"; buckets: WrappedBucket[]; peak: number; unit: string }
  | { kind: "ranking"; rows: { label: string; value: string; image: string | null }[] }
  | { kind: "poster"; posterPath: string | null; title: string; href: string };

export type StorySlide = {
  id: string;
  tone: StoryTone;
  eyebrow: string;
  title: string;
  caption: string | null;
  visual: StoryVisual | null;
  soundtrackHref?: string;
};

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

function peakOf(buckets: WrappedBucket[]): number {
  let peak = 0;
  buckets.forEach((bucket, index) => {
    if (bucket.count > (buckets[peak]?.count ?? 0)) peak = index;
  });
  return peak;
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

function introSlide(wrapped: WrappedSummary): StorySlide {
  return {
    id: "intro",
    tone: "violet",
    eyebrow: `${wrapped.year} wrapped`,
    title: `${formatHours(wrapped.totalMinutes)} on screen`,
    caption: `${plural(wrapped.watchDays, "watch day")} and ${plural(wrapped.totalWatchCount, "logged session")}.`,
    visual: null,
  };
}

function streakSlides(wrapped: WrappedSummary): StorySlide[] {
  const slides: StorySlide[] = [];
  if (wrapped.longestStreak >= MIN_STREAK) {
    slides.push({
      id: "streak",
      tone: "ember",
      eyebrow: "longest streak",
      title: `${wrapped.longestStreak} days in a row`,
      caption: "You watched something every one of them.",
      visual: null,
    });
  }
  if (wrapped.busiestDay && wrapped.busiestDay.minutes > 0) {
    slides.push({
      id: "busiest-day",
      tone: "coral",
      eyebrow: "busiest day",
      title: formatDay(wrapped.busiestDay.date),
      caption: `${formatHours(wrapped.busiestDay.minutes)} across ${plural(wrapped.busiestDay.watchCount, "session")}.`,
      visual: null,
    });
  }
  return slides;
}

function rhythmSlides(wrapped: WrappedSummary): StorySlide[] {
  const { weekdays, months } = wrapped.shape;
  if (wrapped.watchDays === 0) return [];
  const weekday = peakOf(weekdays);
  const month = peakOf(months);
  return [
    {
      id: "weekday",
      tone: "tide",
      eyebrow: "your week",
      title: `${WEEKDAYS[weekday]}s are your day`,
      caption: `${plural(weekdays[weekday]?.count ?? 0, "day")} of watching, more than any other weekday.`,
      visual: { kind: "histogram", buckets: weekdays, peak: weekday, unit: "days" },
    },
    {
      id: "month",
      tone: "moss",
      eyebrow: "your year",
      title: `${MONTHS[month]} was your month`,
      caption: `${plural(months[month]?.count ?? 0, "watch day")}, your busiest stretch.`,
      visual: { kind: "histogram", buckets: months, peak: month, unit: "days" },
    },
  ];
}

function discoverySlide(wrapped: WrappedSummary): StorySlide[] {
  const { newGenres } = wrapped.history;
  if (newGenres.length === 0) return [];
  const shown = newGenres.slice(0, RANKING_ROWS);
  const share = new Map(wrapped.topGenres.map((genre) => [genre.name, genre.share]));
  return [
    {
      id: "discovery",
      tone: "moss",
      eyebrow: "new territory",
      title:
        newGenres.length === 1
          ? `${newGenres[0]} was new to you`
          : `${plural(newGenres.length, "genre")} you had never watched`,
      caption: "First time in your history.",
      visual: {
        kind: "ranking",
        rows: shown.map((name) => ({
          label: name,
          value: formatShare(share.get(name) ?? 0),
          image: null,
        })),
      },
    },
  ];
}

function yearOverYearSlide(wrapped: WrappedSummary): StorySlide[] {
  const { previous } = wrapped.history;
  if (!previous || previous.minutes === 0 || wrapped.totalMinutes === 0) return [];
  const change = (wrapped.totalMinutes - previous.minutes) / previous.minutes;
  const percent = Math.round(Math.abs(change) * 100);
  if (percent === 0) {
    return [
      {
        id: "year-over-year",
        tone: "tide",
        eyebrow: `${wrapped.year} against ${previous.year}`,
        title: "Almost exactly the same",
        caption: `${formatHours(previous.minutes)} then, ${formatHours(wrapped.totalMinutes)} now.`,
        visual: null,
      },
    ];
  }
  return [
    {
      id: "year-over-year",
      tone: change > 0 ? "ember" : "tide",
      eyebrow: `${wrapped.year} against ${previous.year}`,
      title: `${percent}% ${change > 0 ? "more" : "less"} than ${previous.year}`,
      caption: `${formatHours(previous.minutes)} then, ${formatHours(wrapped.totalMinutes)} now.`,
      visual: null,
    },
  ];
}

function genreSlide(wrapped: WrappedSummary): StorySlide[] {
  const [first] = wrapped.topGenres;
  if (!first) return [];
  return [
    {
      id: "genres",
      tone: "orchid",
      eyebrow: "genres",
      title: `${first.name} kept pulling you back`,
      caption: `${formatShare(first.share)} of your time.`,
      visual: {
        kind: "ranking",
        rows: wrapped.topGenres.slice(0, RANKING_ROWS).map((genre) => ({
          label: genre.name,
          value: formatShare(genre.share),
          image: null,
        })),
      },
    },
  ];
}

function posterVisual(title: WrappedTitleStat): StoryVisual {
  return {
    kind: "poster",
    posterPath: title.posterPath,
    title: title.title,
    href: `/media/${title.slug}`,
  };
}

function titleSlides(wrapped: WrappedSummary): StorySlide[] {
  const slides: StorySlide[] = [];
  const [favorite] = wrapped.favorites;
  if (favorite && favorite.score100 !== null) {
    slides.push({
      id: "favorite",
      tone: "gold",
      eyebrow: "your favorite",
      title: favorite.title,
      caption: `Rated ${formatScore(favorite.score100, "score100")}. The highest of your year.`,
      visual: posterVisual(favorite),
      soundtrackHref: soundtrackHref(favorite.title),
    });
  }
  const [longest] = wrapped.topTitles;
  if (longest && longest.minutes > 0) {
    const rating =
      longest.score100 === null
        ? "You never rated it."
        : `You rated it ${formatScore(longest.score100, "score100")}.`;
    slides.push({
      id: "most-time",
      tone: "ember",
      eyebrow: "most time",
      title: `${longest.title} took ${formatHours(longest.minutes)}`,
      caption: rating,
      visual: posterVisual(longest),
      soundtrackHref: soundtrackHref(longest.title),
    });
  }
  return slides;
}

function habitSlides(wrapped: WrappedSummary): StorySlide[] {
  const { scores, unrated, decades } = wrapped.shape;
  const slides: StorySlide[] = [];
  if (scores.some((bucket) => bucket.count > 0)) {
    const peak = peakOf(scores);
    const top = Number(scores[peak]?.label ?? 0);
    slides.push({
      id: "ratings",
      tone: "violet",
      eyebrow: "how you rate",
      title: `Most of your ratings land in the ${top - 9}s`,
      caption: unrated > 0 ? `${plural(unrated, "title")} went unrated.` : null,
      visual: { kind: "histogram", buckets: scores, peak, unit: "titles" },
    });
  }
  if (decades.length > 1) {
    const peak = peakOf(decades);
    slides.push({
      id: "decades",
      tone: "tide",
      eyebrow: "when it was made",
      title: `The ${decades[peak]?.label} led your year`,
      caption: `${plural(decades[peak]?.count ?? 0, "title")} from that decade.`,
      visual: { kind: "histogram", buckets: decades, peak, unit: "titles" },
    });
  }
  return slides;
}

function peopleRows(people: WrappedPersonStat[]) {
  return people.slice(0, RANKING_ROWS).map((person) => ({
    label: person.name,
    value: plural(person.titleCount, "title"),
    image: person.profilePath,
  }));
}

function peopleSlides(wrapped: WrappedSummary): StorySlide[] {
  const slides: StorySlide[] = [];
  const [actor] = wrapped.topActors;
  if (actor) {
    slides.push({
      id: "actors",
      tone: "coral",
      eyebrow: "the faces",
      title: `${actor.name} was everywhere`,
      caption: `${plural(actor.titleCount, "title")} and ${formatHours(actor.minutes)} of your year.`,
      visual: { kind: "ranking", rows: peopleRows(wrapped.topActors) },
    });
  }
  const [director] = wrapped.topDirectors;
  if (director) {
    slides.push({
      id: "directors",
      tone: "moss",
      eyebrow: "behind the camera",
      title: `${director.name} steered your year`,
      caption: `${plural(director.titleCount, "title")} and ${formatHours(director.minutes)}.`,
      visual: { kind: "ranking", rows: peopleRows(wrapped.topDirectors) },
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

function hourLabel(hour: number): string {
  const suffix = hour < 12 ? "a" : "p";
  return `${hour % 12 === 0 ? 12 : hour % 12}${suffix}`;
}

function clockBuckets(clock: number[]): WrappedBucket[] {
  return clock.map((count, hour) => ({ label: hourLabel(hour), count, minutes: 0 }));
}

function nightShare(clock: number[]): number {
  const total = clock.reduce((sum, count) => sum + count, 0);
  if (total < MIN_CLOCK_SESSIONS) return 0;
  const night = clock.slice(0, NIGHT_HOURS).reduce((sum, count) => sum + count, 0);
  return night / total;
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

function scaleSlides(wrapped: WrappedSummary): StorySlide[] {
  const slides: StorySlide[] = [];
  const days = wrapped.totalMinutes / 1440;
  if (days >= 1) {
    slides.push({
      id: "scale",
      tone: "gold",
      eyebrow: "in days",
      title: `${days.toFixed(1)} full days`,
      caption: "Back to back, no sleep, no breaks.",
      visual: null,
    });
  }
  const [movies, shows] = wrapped.formatBreakdown;
  if (movies && shows && movies.watchCount > 0 && shows.watchCount > 0) {
    slides.push({
      id: "split",
      tone: "tide",
      eyebrow: "movies or shows",
      title: movies.share >= shows.share ? "More movies than shows" : "More shows than movies",
      caption: `${formatShare(movies.share)} movies, ${formatShare(shows.share)} shows.`,
      visual: null,
    });
  }
  return slides;
}

function bookendSlides(wrapped: WrappedSummary): StorySlide[] {
  const { first, last } = wrapped.moments;
  const slides: StorySlide[] = [];
  if (first) {
    slides.push({
      id: "first",
      tone: "moss",
      eyebrow: `your year began ${formatDay(first.date)}`,
      title: first.title.title,
      caption: "The first thing you logged.",
      visual: posterVisual(first.title),
    });
  }
  if (last && last.title.mediaId !== first?.title.mediaId) {
    slides.push({
      id: "last",
      tone: "orchid",
      eyebrow: `latest, ${formatDay(last.date)}`,
      title: last.title.title,
      caption: "Where the year stands now.",
      visual: posterVisual(last.title),
    });
  }
  return slides;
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
    });
  }
  if (moments.longestMovie) {
    slides.push({
      id: "longest-movie",
      tone: "violet",
      eyebrow: "longest movie",
      title: moments.longestMovie.title,
      caption: `${formatHours(moments.longestMovie.minutes)} in one sitting.`,
      visual: posterVisual(moments.longestMovie),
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
    });
  }
  if (moments.lowest && moments.lowest.score100 !== null) {
    slides.push({
      id: "lowest",
      tone: "tide",
      eyebrow: "the low point",
      title: moments.lowest.title,
      caption: `Rated ${formatScore(moments.lowest.score100, "score100")}, your lowest.`,
      visual: posterVisual(moments.lowest),
    });
  }
  return slides;
}

function clockSlide(wrapped: WrappedSummary): StorySlide[] {
  const { clock } = wrapped.moments;
  if (clock.reduce((sum, count) => sum + count, 0) < MIN_CLOCK_SESSIONS) return [];
  const buckets = clockBuckets(clock);
  const peak = peakOf(buckets);
  return [
    {
      id: "clock",
      tone: "violet",
      eyebrow: "your watch clock",
      title: `${hourLabel(peak)} is your hour`,
      caption: `${plural(clock[peak] ?? 0, "session")} started then.`,
      visual: { kind: "histogram", buckets, peak, unit: "sessions" },
    },
  ];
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
export function buildStory(wrapped: WrappedSummary): StorySlide[] {
  if (wrapped.totalWatchCount === 0) return [];
  return [
    introSlide(wrapped),
    ...scaleSlides(wrapped),
    ...yearOverYearSlide(wrapped),
    ...bookendSlides(wrapped),
    ...streakSlides(wrapped),
    ...rhythmSlides(wrapped),
    ...clockSlide(wrapped),
    ...genreSlide(wrapped),
    ...discoverySlide(wrapped),
    ...titleSlides(wrapped),
    ...habitSlides(wrapped),
    ...peopleSlides(wrapped),
    ...quirkSlides(wrapped),
    archetypeSlide(wrapped),
  ];
}
