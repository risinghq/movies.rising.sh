<script setup lang="ts">
import type { WrappedFormatStat, WrappedGenreStat } from "@/domain/insights/wrapped";
import { formatScore } from "@/domain/rating";
import PageSection from "@/components/ui/PageSection.vue";
import { countText } from "@/shared/voices";
import { formatMetric } from "./format";
import ShareBar from "./ShareBar.vue";

defineProps<{ genres: WrappedGenreStat[]; formats: WrappedFormatStat[] }>();

function genreFacts(genre: WrappedGenreStat) {
  return [
    countText(genre.titleCount, "title"),
    genre.meanScore === null ? null : `average ${formatScore(genre.meanScore, "score100")}`,
    formatMetric(genre.minutes, genre.watchCount),
  ]
    .filter(Boolean)
    .join(" · ");
}
</script>

<template>
  <div class="grid items-start gap-10 lg:grid-cols-2">
    <PageSection title="genres" hint="what your watch time kept orbiting around.">
      <ul v-if="genres.length > 0" class="panel font-mono">
        <li v-for="genre in genres" :key="genre.name" class="flex flex-col gap-2 px-4 py-3">
          <div class="flex flex-wrap items-baseline justify-between gap-x-3">
            <span class="text-sm text-fg">{{ genre.name.toLowerCase() }}</span>
            <span class="text-xs text-fg-subtle">{{ genreFacts(genre) }}</span>
          </div>
          <ShareBar :share="genre.share" />
        </li>
      </ul>
      <p v-else class="panel-empty">no genres yet.</p>
    </PageSection>

    <PageSection title="watch mix" hint="how your time split between movies and shows.">
      <ul class="panel font-mono">
        <li v-for="format in formats" :key="format.mediaType" class="flex flex-col gap-2 px-4 py-3">
          <div class="flex items-baseline justify-between gap-3">
            <span class="text-sm text-fg">{{ format.label }}</span>
            <span class="text-xs text-fg-subtle">
              {{ formatMetric(format.minutes, format.watchCount) }}
            </span>
          </div>
          <ShareBar :share="format.share" />
        </li>
      </ul>
    </PageSection>
  </div>
</template>
