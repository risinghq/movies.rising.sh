<script setup lang="ts">
import type { WrappedTitleStat } from "@/domain/insights/wrapped";
import { formatScore, type RatingSystem } from "@/domain/rating";
import PosterCard from "@/components/media/PosterCard.vue";
import PageSection from "@/components/ui/PageSection.vue";
import { formatMetric } from "./format";

const props = defineProps<{ titles: WrappedTitleStat[]; ratingSystem: RatingSystem }>();

function facts(title: WrappedTitleStat) {
  const time = formatMetric(title.minutes, title.watchCount);
  if (title.score100 === null) return time;
  return `${formatScore(title.score100, props.ratingSystem)} · ${time}`;
}
</script>

<template>
  <PageSection title="favorites" hint="your best rated titles, then the most watched.">
    <ol class="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
      <li v-for="title in titles" :key="title.mediaId">
        <PosterCard
          :title="title.title"
          :subtitle="facts(title)"
          :poster-path="title.posterPath"
          :slug="title.slug"
        />
      </li>
    </ol>
  </PageSection>
</template>
