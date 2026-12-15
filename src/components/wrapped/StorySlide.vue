<script setup lang="ts">
import { tmdbImage } from "@/shared/tmdb-image";
import Histogram from "./Histogram.vue";
import type { StorySlide } from "./story";

defineProps<{ slide: StorySlide; tint: string }>();
</script>

<template>
  <div class="flex w-full flex-col items-center gap-5 text-center text-white">
    <p class="rise text-xs font-mono uppercase tracking-widest" :style="{ color: tint, '--i': 0 }">
      {{ slide.eyebrow }}
    </p>

    <a
      v-if="slide.visual?.kind === 'poster'"
      :href="slide.visual.href"
      class="rise block w-44 overflow-hidden rounded-lg"
      :style="{ '--i': 1, boxShadow: `0 20px 60px -10px ${tint}88` }"
    >
      <img
        v-if="slide.visual.posterPath"
        :src="tmdbImage(slide.visual.posterPath, 'w342')"
        :alt="`${slide.visual.title} poster`"
      />
    </a>

    <h2 class="rise text-balance text-4xl font-mono font-bold leading-tight" :style="{ '--i': 2 }">
      {{ slide.title }}
    </h2>
    <p v-if="slide.caption" class="rise max-w-xs text-base text-white/70" :style="{ '--i': 3 }">
      {{ slide.caption }}
    </p>

    <a
      v-if="slide.soundtrackHref"
      :href="slide.soundtrackHref"
      target="_blank"
      rel="noopener"
      class="rise text-sm font-mono underline underline-offset-4"
      :style="{ '--i': 4, color: tint }"
    >
      find the soundtrack ↗
    </a>

    <Histogram
      v-if="slide.visual?.kind === 'histogram'"
      class="rise w-full"
      :style="{ '--i': 4 }"
      :buckets="slide.visual.buckets"
      :unit="slide.visual.unit"
      :peak="slide.visual.peak"
      :tint="tint"
      height-class="h-40"
    />

    <ol v-else-if="slide.visual?.kind === 'ranking'" class="flex w-full flex-col gap-2">
      <li
        v-for="(row, index) in slide.visual.rows"
        :key="row.label"
        class="rise flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2 text-left"
        :style="{ '--i': 4 + index }"
      >
        <span class="w-4 text-xs font-mono text-white/50">{{ index + 1 }}</span>
        <img
          v-if="row.image"
          :src="tmdbImage(row.image, 'w185')"
          :alt="row.label"
          class="object-cover"
          :class="
            slide.visual.imageShape === 'poster' ? 'h-12 w-8 rounded-sm' : 'size-8 rounded-full'
          "
          loading="lazy"
        />
        <span class="min-w-0 flex-1 truncate text-sm font-mono">{{ row.label }}</span>
        <span class="text-xs font-mono text-white/60">{{ row.value }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.rise {
  animation: rise 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--i, 0) * 70ms);
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rise {
    animation: none;
  }
}
</style>
