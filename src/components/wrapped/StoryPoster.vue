<script setup lang="ts">
import { tmdbImage } from "@/shared/tmdb-image";

defineProps<{ href: string; posterPath: string | null; title: string; tint: string }>();
</script>

<template>
  <a
    :href="href"
    class="story-rise pointer-events-auto block w-44 overflow-hidden rounded-lg"
    :style="{ '--i': 1, boxShadow: `0 20px 60px -10px ${tint}88` }"
  >
    <img v-if="posterPath" :src="tmdbImage(posterPath, 'w342')" :alt="`${title} poster`" />
  </a>
</template>
