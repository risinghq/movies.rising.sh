<script setup lang="ts">
import type { WrappedTitleStat } from "@/domain/insights/wrapped";
import { formatScore, type RatingSystem } from "@/domain/rating";
import { tmdbImage } from "@/shared/tmdb-image";
import { formatMetric } from "./format";

defineProps<{ titles: WrappedTitleStat[]; ratingSystem: RatingSystem }>();
</script>

<template>
  <section class="flex flex-col gap-6 border-b border-border pb-10">
    <div class="flex flex-col gap-2">
      <h2 class="text-sm font-mono text-fg-muted">favorites</h2>
      <p class="text-sm text-fg-subtle">The titles you rated highest this year.</p>
    </div>

    <ol class="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-5">
      <li v-for="(title, index) in titles" :key="title.mediaId">
        <a :href="`/media/${title.slug}`" class="group flex flex-col gap-3">
          <div class="poster-wrap outline outline-1 -outline-offset-1 outline-white/10">
            <img
              v-if="title.posterPath"
              :src="tmdbImage(title.posterPath, 'w342')"
              :alt="`${title.title} poster`"
              loading="lazy"
              decoding="async"
            />
            <div
              v-else
              class="flex h-full w-full items-end bg-bg-elevated p-3 text-xs font-mono text-fg-subtle"
            >
              no poster
            </div>
          </div>

          <div class="flex min-w-0 flex-col gap-1">
            <span
              class="text-xs font-mono tabular-nums"
              :class="index === 0 ? 'text-accent' : 'text-fg-subtle'"
            >
              #{{ index + 1 }}
            </span>
            <span class="text-sm font-mono text-fg transition-colors group-hover:text-accent">
              {{ title.title }}
            </span>
            <span class="text-[0.7rem] font-mono text-fg-subtle">
              <span v-if="title.score100 !== null" class="text-fg-muted">
                {{ formatScore(title.score100, ratingSystem) }} ·
              </span>
              {{ formatMetric(title.minutes, title.watchCount) }}
            </span>
          </div>
        </a>
      </li>
    </ol>
  </section>
</template>
