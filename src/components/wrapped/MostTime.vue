<script setup lang="ts">
import type { WrappedTitleStat } from "@/domain/insights/wrapped";
import { formatScore, type RatingSystem } from "@/domain/rating";
import { formatMetric } from "./format";

defineProps<{ titles: WrappedTitleStat[]; ratingSystem: RatingSystem }>();
</script>

<template>
  <section class="flex flex-col gap-6 border-b border-border pb-10">
    <div class="flex flex-col gap-2">
      <h2 class="text-sm font-mono text-fg-muted">most time</h2>
      <p class="text-sm text-fg-subtle">Where the hours went, liked or not.</p>
    </div>

    <ol class="flex flex-col divide-y divide-border">
      <li v-for="(title, index) in titles" :key="title.mediaId">
        <a
          :href="`/media/${title.slug}`"
          class="group flex items-baseline gap-4 py-3 font-mono text-sm"
        >
          <span class="w-6 text-fg-subtle">{{ index + 1 }}</span>
          <span class="flex-1 text-fg transition-colors group-hover:text-accent">
            {{ title.title }}
          </span>
          <span v-if="title.score100 !== null" class="text-xs text-fg-subtle">
            {{ formatScore(title.score100, ratingSystem) }}
          </span>
          <span class="text-xs text-fg-subtle">
            {{ formatMetric(title.minutes, title.watchCount) }}
          </span>
        </a>
      </li>
    </ol>
  </section>
</template>
