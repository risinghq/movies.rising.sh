<script setup lang="ts">
import { tmdbImage } from "@/shared/tmdb-image";
import type { RankingRow } from "./story";

defineProps<{ rows: RankingRow[]; imageShape: "round" | "poster" }>();
</script>

<template>
  <ol class="flex w-full flex-col gap-2">
    <li
      v-for="(row, index) in rows"
      :key="row.label"
      class="story-rise flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2 text-left"
      :style="{ '--i': 4 + index }"
    >
      <span class="w-4 text-xs font-mono text-white/50">{{ index + 1 }}</span>
      <img
        v-if="row.image"
        :src="tmdbImage(row.image, 'w185')"
        :alt="row.label"
        class="object-cover"
        :class="imageShape === 'poster' ? 'h-12 w-8 rounded-sm' : 'size-8 rounded-full'"
        loading="lazy"
      />
      <span class="min-w-0 flex-1 truncate text-sm font-mono">{{ row.label }}</span>
      <span class="text-xs font-mono text-white/60">{{ row.value }}</span>
    </li>
  </ol>
</template>
