<script setup lang="ts">
import { computed } from "vue";
import FilmScreen from "@/components/media/FilmScreen.vue";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import type { WrappedSummary } from "@/domain/insights/wrapped";
import { againstLastYear, formatDay, formatHours, formatShare, joinNames, plural } from "./format";
import YearInFilms from "./YearInFilms.vue";

/** The year in its posters and in one sentence, on a still from the film loved most. */
const props = defineProps<{ wrapped: WrappedSummary; displayName: string; storyHref: string }>();
defineSlots<{
  /** Whose year it is. */
  default?: () => unknown;
}>();

/** A run of two days happens to everyone. */
const MIN_STREAK = 3;

const cover = computed(() => {
  const { favorites, topTitles } = props.wrapped;
  return [...favorites, ...topTitles].find(({ backdropPath }) => backdropPath) ?? null;
});

const lead = computed(() => {
  const { totalMinutes, totalWatchCount, watchDays } = props.wrapped;
  const amount =
    totalMinutes > 0
      ? `${formatHours(totalMinutes)} on screen`
      : plural(totalWatchCount, "watch", "watches");
  return `${amount}, over ${plural(watchDays, "day")}.`;
});

function formatSplit({ formatBreakdown }: WrappedSummary) {
  if (formatBreakdown.some(({ watchCount }) => watchCount === 0)) return null;
  return `${joinNames(formatBreakdown.map(({ share, label }) => `${formatShare(share)} ${label}`))}.`;
}

const details = computed(() => {
  const { busiestDay, longestStreak, watchDays } = props.wrapped;
  return [
    againstLastYear(props.wrapped),
    formatSplit(props.wrapped),
    longestStreak >= MIN_STREAK && `${longestStreak} days in a row at best.`,
    watchDays > 1 &&
      busiestDay?.minutes &&
      `${formatHours(busiestDay.minutes)} on ${formatDay(busiestDay.date)} alone.`,
  ]
    .filter(Boolean)
    .join(" ");
});
</script>

<template>
  <header class="year-hero" :class="{ pictured: cover }" :data-ground="cover ? 'dark' : null">
    <FilmScreen v-if="cover" :film="cover" />

    <div class="container inner">
      <slot />
      <div class="sum">
        <h1 class="year">
          <span class="sr-only">{{ displayName }}'s year in films, </span>
          <YearInFilms :year="wrapped.year" :posters="wrapped.posters" />
        </h1>
        <div class="words">
          <p class="lead">{{ lead }}</p>
          <p v-if="details" class="details">{{ details }}</p>
          <ButtonLink :href="storyHref" variant="primary">
            <span class="i-lucide:play size-3.5" aria-hidden="true" />
            play the story
          </ButtonLink>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.year-hero {
  position: relative;
  isolation: isolate;
  color: var(--fg);
  font-family: var(--font-mono, monospace);
}

.inner {
  display: grid;
  gap: 2rem;
  padding-block: 0.75rem 1.5rem;
}

.pictured .inner {
  gap: clamp(5rem, 14vw, 11rem);
}

.sum {
  display: grid;
  gap: 1.5rem;
  container-type: inline-size;
}

.year {
  display: flex;
  margin-inline-start: -0.03em;
  font-size: min(41cqi, 26rem);
}

.words {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
}

.lead {
  font-size: clamp(1.25rem, 5cqi, 2rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.2;
  text-wrap: balance;
}

.words > :last-child {
  margin-block-start: 0.75rem;
}

.details {
  max-inline-size: 60ch;
  color: var(--fg-muted);
  font-size: 0.875rem;
  line-height: 1.6;
}
</style>
