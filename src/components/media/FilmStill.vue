<script setup lang="ts">
import { computed } from "vue";
import { tmdbImage } from "@/shared/tmdb-image";

/** A wide picture from a film, or its poster cut wide when it has none. */
const props = defineProps<{
  film: { posterPath: string | null; backdropPath: string | null };
  /** The width it shows at, as the `sizes` of an image. */
  sizes: string;
  loading?: "lazy" | "eager";
}>();

const WIDTHS = [300, 780, 1280] as const;

const image = computed(() => {
  const { backdropPath, posterPath } = props.film;
  if (!backdropPath) return posterPath && { src: tmdbImage(posterPath, "w780"), srcset: undefined };
  return {
    src: tmdbImage(backdropPath, "w780"),
    srcset: WIDTHS.map((width) => `${tmdbImage(backdropPath, `w${width}`)} ${width}w`).join(", "),
  };
});
</script>

<template>
  <img
    v-if="image"
    :src="image.src"
    :srcset="image.srcset"
    :sizes="sizes"
    :loading="loading ?? 'lazy'"
    :fetchpriority="loading === 'eager' ? 'high' : undefined"
    alt=""
    decoding="async"
    class="still"
    :class="{ poster: !film.backdropPath }"
  />
</template>

<style scoped>
.still {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  object-position: 50% 25%;
}

/* A face is near the top of a poster. */
.poster {
  object-position: 50% 15%;
}
</style>
