<script setup lang="ts">
import { tmdbImage } from "@/shared/tmdb-image";
import type { StoryGuess } from "./story";

defineProps<{ guess: StoryGuess; tint: string }>();
defineEmits<{ pick: [option: number] }>();
</script>

<template>
  <div class="flex w-full flex-col items-center gap-6 text-center text-white">
    <p
      class="story-rise text-xs font-mono uppercase tracking-widest"
      :style="{ color: tint, '--i': 0 }"
    >
      guess
    </p>
    <h2
      class="story-rise text-balance text-3xl font-mono font-bold leading-tight"
      :style="{ '--i': 1 }"
    >
      {{ guess.question }}
    </h2>
    <div
      class="pointer-events-auto grid w-full gap-3"
      :class="guess.imageShape === 'poster' ? 'grid-cols-3' : 'grid-cols-1'"
    >
      <button
        v-for="(option, position) in guess.options"
        :key="option.label"
        type="button"
        class="story-rise flex rounded-xl bg-white/10 p-2 text-sm font-mono active:scale-95"
        :class="
          guess.imageShape === 'poster'
            ? 'flex-col items-center gap-2'
            : 'items-center gap-3 px-4 py-3 text-left'
        "
        :style="{ '--i': 2 + position }"
        @click="$emit('pick', position)"
      >
        <img
          v-if="option.image"
          :src="tmdbImage(option.image, guess.imageShape === 'poster' ? 'w185' : 'w92')"
          :alt="option.label"
          class="object-cover"
          :class="
            guess.imageShape === 'poster' ? 'aspect-2/3 w-full rounded-md' : 'size-10 rounded-full'
          "
        />
        <span class="min-w-0" :class="guess.imageShape === 'poster' ? 'line-clamp-2' : 'truncate'">
          {{ option.label }}
        </span>
      </button>
    </div>
  </div>
</template>
