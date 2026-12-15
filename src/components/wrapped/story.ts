import type {
  WrappedBucket,
  WrappedPersonStat,
  WrappedSummary,
  WrappedTitleStat,
} from "@/domain/insights/wrapped";
import { formatScore } from "@/domain/rating";
import { formatDay, formatHours, formatNumber, formatShare } from "./format";

export type StoryTone = "violet" | "ember" | "moss" | "coral" | "tide" | "orchid" | "gold";

export type StoryVisual =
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
};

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

// A slide with nothing to say is left out, so a thin year gets a short story.
export function buildStory(wrapped: WrappedSummary): StorySlide[] {
  if (wrapped.totalWatchCount === 0) return [];
  return [
    introSlide(wrapped),
    ...streakSlides(wrapped),
    ...rhythmSlides(wrapped),
    ...genreSlide(wrapped),
    ...titleSlides(wrapped),
    ...habitSlides(wrapped),
    ...peopleSlides(wrapped),
  ];
}
