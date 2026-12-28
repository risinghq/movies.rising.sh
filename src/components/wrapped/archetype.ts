import type { WrappedSummary } from "@/domain/insights/wrapped";

const MIN_CLOCK_SESSIONS = 10;
const NIGHT_HOURS = 5;
const NIGHT_OWL_SHARE = 0.35;
const MARATHON_EPISODES = 5;
const REWATCHER_PLAYS = 3;
const STREAKER_DAYS = 14;
const CRITIC_GAP = 10;
const CINEPHILE_SHARE = 0.75;

type Archetype = { name: string; line: string };

type Trait = Archetype & { fits: (wrapped: WrappedSummary) => boolean };

const sum = (counts: readonly number[]) => counts.reduce((total, count) => total + count, 0);

function nightShare(clock: readonly number[]): number {
  const total = sum(clock);
  return total < MIN_CLOCK_SESSIONS ? 0 : sum(clock.slice(0, NIGHT_HOURS)) / total;
}

/** From the most distinctive to the least. The first that fits is the one a viewer gets. */
const TRAITS: Trait[] = [
  {
    name: "the night owl",
    line: "most of your watching starts after midnight.",
    fits: ({ moments }) => nightShare(moments.clock) >= NIGHT_OWL_SHARE,
  },
  {
    name: "the marathoner",
    line: "when a show hooks you, the day is gone.",
    fits: ({ moments }) => (moments.binge?.episodes ?? 0) >= MARATHON_EPISODES,
  },
  {
    name: "the rewatcher",
    line: "you go back to what you love.",
    fits: ({ moments }) => moments.rewatches.extraPlays >= REWATCHER_PLAYS,
  },
  {
    name: "the streaker",
    line: "you showed up, day after day.",
    fits: ({ longestStreak }) => longestStreak >= STREAKER_DAYS,
  },
  {
    name: "the critic",
    line: "you trust your own score over the crowd's.",
    fits: ({ moments }) => !!moments.hotTake || Math.abs(moments.tasteGap ?? 0) >= CRITIC_GAP,
  },
  {
    name: "the cinephile",
    line: "movies are your thing.",
    fits: ({ formatBreakdown }) =>
      formatBreakdown.some(
        ({ mediaType, share }) => mediaType === "movie" && share >= CINEPHILE_SHARE,
      ),
  },
];

const STEADY: Archetype = {
  name: "the steady viewer",
  line: "a little, often. that is a habit worth having.",
};

export function archetypeOf(wrapped: WrappedSummary): Archetype {
  return TRAITS.find(({ fits }) => fits(wrapped)) ?? STEADY;
}
