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
  <div class="poster-frame">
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

<style scoped>
.poster-frame {
  position: relative;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  border-radius: 0.5rem;
  background: var(--bg-elevated);
}

img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

/* Only a poster that leads somewhere answers the pointer. */
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  a:hover > .poster-frame img {
    transform: scale(1.04);
  }
}
</style>
