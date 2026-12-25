<script setup lang="ts">
import { tmdbImage, type TmdbImageSize } from "@/shared/tmdb-image";

// The title always stands beside a poster, so the image has no text of its own.
withDefaults(
  defineProps<{
    path?: string | null;
    title: string;
    size?: TmdbImageSize;
    loading?: "lazy" | "eager";
  }>(),
  { size: "w342", loading: "lazy" },
);
</script>

<template>
  <div class="poster-wrap relative">
    <img v-if="path" :src="tmdbImage(path, size)" alt="" :loading="loading" decoding="async" />
    <div
      v-else
      class="flex h-full w-full items-center justify-center p-2 text-center font-mono text-xs text-fg-subtle"
      aria-hidden="true"
    >
      {{ title }}
    </div>
    <slot />
  </div>
</template>
