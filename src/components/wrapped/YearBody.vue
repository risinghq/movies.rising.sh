<script setup lang="ts">
import { computed } from "vue";
import PosterCard from "@/components/media/PosterCard.vue";
import PageSection from "@/components/ui/PageSection.vue";
import type { WrappedSummary, WrappedTitleStat } from "@/domain/insights/wrapped";
import { formatHours, formatMetric, formatShare } from "./format";
import { leadingGenre } from "./leading-genre";
import RankedBars from "./RankedBars.vue";
import YearCharts from "./YearCharts.vue";
import YearPeople from "./YearPeople.vue";

const props = defineProps<{ wrapped: WrappedSummary; peopleHref: string }>();

const DIRECTORS = 4;

const directors = computed(() => props.wrapped.topDirectors.slice(0, DIRECTORS));

function verdict({ score100, minutes, watchCount }: WrappedTitleStat) {
  return score100 === null ? formatMetric(minutes, watchCount) : `rated ${Math.round(score100)}`;
}

// Unrated titles fill the places left over, so a year without scores has no favorites.
const favoritesTitle = computed(() =>
  props.wrapped.favorites.some(({ score100 }) => score100 !== null)
    ? "the favorites"
    : "what was watched",
);

/** With one title, a ranking has nothing to rank. */
const isRanked = computed(() => props.wrapped.topTitles.length > 1);

const hours = computed(() => {
  const titles = props.wrapped.topTitles.filter(({ minutes }) => minutes > 0);
  const longest = titles[0]?.minutes ?? 1;
  return titles.map(({ mediaId, title, slug, posterPath, minutes }) => ({
    key: mediaId,
    label: title,
    value: formatHours(minutes),
    share: minutes / longest,
    film: { slug, posterPath },
  }));
});

const genresTitle = computed(() => {
  const leader = leadingGenre(props.wrapped);
  return leader ? `${leader.name.toLowerCase()} above all` : "the genres";
});

const genres = computed(() => {
  const { topGenres } = props.wrapped;
  const largest = topGenres[0]?.share || 1;
  return topGenres.map(({ name, share }) => ({
    key: name,
    label: name.toLowerCase(),
    value: formatShare(share),
    share: share / largest,
  }));
});
</script>

<template>
  <PageSection v-if="wrapped.favorites.length" :title="favoritesTitle">
    <ol class="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
      <li v-for="title in wrapped.favorites" :key="title.mediaId">
        <PosterCard
          :title="title.title"
          :subtitle="verdict(title)"
          :poster-path="title.posterPath"
          :slug="title.slug"
        />
      </li>
    </ol>
  </PageSection>

  <PageSection v-if="wrapped.topActors.length" title="the faces on screen">
    <template #aside>
      <a :href="peopleHref" class="-my-3 py-3 accent-link">see everyone</a>
    </template>
    <YearPeople :people="wrapped.topActors" />
  </PageSection>

  <div v-if="isRanked && (hours.length || genres.length)" class="year-pair">
    <PageSection v-if="hours.length" title="where the hours went">
      <RankedBars :bars="hours" />
    </PageSection>
    <PageSection v-if="genres.length" :title="genresTitle">
      <RankedBars :bars="genres" />
    </PageSection>
  </div>

  <PageSection v-if="directors.length" title="the ones behind the camera">
    <YearPeople :people="directors" />
  </PageSection>

  <YearCharts :shape="wrapped.shape" />
</template>

<style>
/* The wide column and the narrow one keep their edges in every row of the page. */
.year-pair {
  display: grid;
  gap: 3.5rem;
}

@media (width >= 64rem) {
  .year-pair {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    gap: 4rem;
  }

  .year-pair > :only-child {
    grid-column: 1 / -1;
  }
}
</style>
