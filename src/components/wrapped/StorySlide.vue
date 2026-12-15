<script setup lang="ts">
import { tmdbImage } from "@/shared/tmdb-image";
import Histogram from "./Histogram.vue";
import type { StorySlide } from "./story";

defineProps<{ slide: StorySlide; tint: string }>();
</script>

<template>
  <div class="flex w-full max-w-2xl flex-col items-center gap-6 text-center">
    <p class="text-xs font-mono uppercase tracking-widest" :style="{ color: tint }">
      {{ slide.eyebrow }}
    </p>
    <h2 class="text-balance text-4xl font-mono font-bold sm:text-6xl">{{ slide.title }}</h2>
    <p v-if="slide.caption" class="max-w-md text-base text-fg-muted">{{ slide.caption }}</p>

    <Histogram
      v-if="slide.visual?.kind === 'histogram'"
      class="w-full"
      :buckets="slide.visual.buckets"
      :unit="slide.visual.unit"
      :peak="slide.visual.peak"
      :tint="tint"
      height-class="h-44"
    />

    <ol v-else-if="slide.visual?.kind === 'ranking'" class="flex w-full max-w-md flex-col gap-2">
      <li
        v-for="(row, index) in slide.visual.rows"
        :key="row.label"
        class="flex items-center gap-3 rounded-md border border-border bg-bg-subtle/80 px-3 py-2 text-left"
      >
        <span class="w-4 text-xs font-mono text-fg-subtle">{{ index + 1 }}</span>
        <img
          v-if="row.image"
          :src="tmdbImage(row.image, 'w185')"
          :alt="row.label"
          class="size-8 rounded-full object-cover"
          loading="lazy"
        />
        <span class="min-w-0 flex-1 truncate text-sm font-mono">{{ row.label }}</span>
        <span class="text-xs font-mono text-fg-subtle">{{ row.value }}</span>
      </li>
    </ol>

    <a
      v-else-if="slide.visual?.kind === 'poster'"
      :href="slide.visual.href"
      class="poster-wrap block w-36 border border-border"
    >
      <img
        v-if="slide.visual.posterPath"
        :src="tmdbImage(slide.visual.posterPath, 'w342')"
        :alt="`${slide.visual.title} poster`"
      />
    </a>
  </div>
</template>
