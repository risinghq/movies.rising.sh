<script setup lang="ts">
import type { Phrase } from "@/shared/spoken-words";

defineProps<{
  phrase: Phrase;
  /** The word being said, or -1 before the first. */
  wordIndex: number;
  language: string;
}>();
</script>

<template>
  <p :lang="language" class="phrase">
    <template v-for="(word, index) in phrase.words" :key="index">
      <span :class="{ said: index < wordIndex, now: index === wordIndex }">{{ word }}</span
      >{{ " " }}
    </template>
  </p>
</template>

<style scoped>
.phrase {
  color: var(--unsaid, color-mix(in oklab, var(--fg) 45%, var(--bg)));
  font-family: var(--font-sans, sans-serif);
  font-size: var(--phrase-size, 1.5rem);
  font-weight: 500;
  line-height: 1.3;
  text-wrap: pretty;
}

span {
  transition: color 120ms ease-out;
}

.said {
  color: var(--fg);
}

.now {
  color: var(--accent);
}

@media (prefers-reduced-motion: no-preference) {
  .phrase {
    animation: arrive 180ms cubic-bezier(0.23, 1, 0.32, 1);
  }
}

@keyframes arrive {
  from {
    opacity: 0;
    transform: translateY(0.5rem);
  }
}
</style>
