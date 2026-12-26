<script setup lang="ts">
import MediaLink from "./MediaLink.vue";
import { tmdbImage } from "@/shared/tmdb-image";

// The poster thumb and title of a list row, linked to the title page. The
// default slot appends to the "show · 2019" meta line.
defineProps<{
  title: string;
  mediaType: "movie" | "show";
  posterPath?: string | null;
  year: string | null;
  slug?: string | null;
}>();
</script>

<template>
  <MediaLink :slug="slug" class="flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 no-underline">
    <div class="w-8 h-12 shrink-0 overflow-hidden rounded bg-bg-elevated">
      <img
        v-if="posterPath"
        :src="tmdbImage(posterPath, 'w92')"
        alt=""
        loading="lazy"
        decoding="async"
        class="w-full h-full object-cover"
      />
    </div>
    <div class="min-w-0 flex flex-col">
      <span class="line-clamp-2 font-mono text-sm text-fg [overflow-wrap:anywhere]">{{
        title
      }}</span>
      <span class="font-mono text-xs text-fg-subtle">
        {{ mediaType }}<span v-if="year"> · {{ year }}</span><slot />
      </span>
    </div>
  </MediaLink>
</template>
