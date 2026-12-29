<script setup lang="ts">
import { computed } from "vue";
import type { Phrase } from "@/shared/spoken-words";
import "./phrase.css";

const props = defineProps<{
  phrase: Phrase;
  /** The word being said, or -1 before the first. */
  wordIndex: number;
  language: string;
}>();

/** Each word with its place in the phrase, in the row it is set in. */
const rows = computed(() => {
  const words = props.phrase.words.map((word, index) => ({ word, index }));
  const { turnsAt } = props.phrase;
  return turnsAt === null ? [words] : [words.slice(0, turnsAt), words.slice(turnsAt)];
});
</script>

<template>
  <p :lang="language" class="phrase">
    <span v-for="(row, place) in rows" :key="place" class="phrase-row">
      <template v-for="{ word, index } in row" :key="index">
        <span class="word" :class="{ said: index < wordIndex, now: index === wordIndex }">{{
          word
        }}</span
        >{{ " " }}
      </template>
    </span>
  </p>
</template>

<style scoped>
.phrase {
  color: var(--unsaid, color-mix(in oklab, var(--fg) 45%, var(--bg)));
}

.word {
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
