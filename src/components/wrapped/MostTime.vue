<script setup lang="ts">
import { Link } from "@void/vue";
import type { WrappedTitleStat } from "@/domain/insights/wrapped";
import { formatScore, type RatingSystem } from "@/domain/rating";
import PageSection from "@/components/ui/PageSection.vue";
import { formatMetric } from "./format";

defineProps<{ titles: WrappedTitleStat[]; ratingSystem: RatingSystem }>();
</script>

<template>
  <PageSection title="most time" hint="where the hours went, liked or not.">
    <ol class="panel font-mono">
      <li v-for="(title, index) in titles" :key="title.mediaId">
        <Link
          :href="`/media/${title.slug}`"
          class="group flex items-baseline gap-4 px-4 py-3 text-sm focus-ring focus-visible:ring-inset"
        >
          <span class="w-4 shrink-0 text-xs text-fg-subtle tabular-nums">{{ index + 1 }}</span>
          <span class="min-w-0 flex-1 text-fg transition-colors group-hover:text-accent">
            {{ title.title }}
          </span>
          <span v-if="title.score100 !== null" class="shrink-0 text-xs text-fg-subtle">
            {{ formatScore(title.score100, ratingSystem) }}
          </span>
          <span class="shrink-0 text-xs text-fg-subtle">
            {{ formatMetric(title.minutes, title.watchCount) }}
          </span>
        </Link>
      </li>
    </ol>
  </PageSection>
</template>
