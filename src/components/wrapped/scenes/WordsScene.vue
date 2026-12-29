<script setup lang="ts">
import { computed } from "vue";
import { type StoryWord, wordLines, wordScale } from "../story";

/** Words as large as their share, set as large as the screen lets them be. */
const props = defineProps<{ words: StoryWord[] }>();

const sized = computed(() =>
  props.words.map((word) => ({ ...word, lines: wordLines(word), scale: wordScale(word) })),
);

function widest(lengthOf: (word: { label: string; lines: string[] }) => number): number {
  return Math.max(...sized.value.map((word) => lengthOf(word) * word.scale));
}

const fit = computed(() => ({
  "--widest": widest(({ label }) => label.length),
  "--stacked": sized.value.reduce((sum, { scale }) => sum + scale, 0),
  "--widest-line": widest(({ lines }) => Math.max(...lines.map((line) => line.length))),
  "--stacked-lines": sized.value.reduce((sum, { scale, lines }) => sum + scale * lines.length, 0),
}));
</script>

<template>
  <ol class="words-scene" :style="{ ...fit, '--count': words.length }">
    <li
      v-for="({ label, value, scale, lines }, index) in sized"
      :key="label"
      class="row"
      :style="{ '--scale': scale, '--i': index }"
    >
      <span class="word">{{ lines.join("\n") }}</span>
      <span class="value">{{ value }}</span>
    </li>
  </ol>
</template>

<style scoped>
/* A letter of the mono face is 0.6em wide. The share beside a word needs 3.5rem. */
.words-scene {
  --unit: min(
    calc((100cqi - 3.5rem) / (var(--widest) * 0.6)),
    calc((100cqb - 9rem) / var(--stacked))
  );

  align-self: end;
}

.row {
  display: flex;
  align-items: last baseline;
  gap: 0.75rem;
}

.word {
  font-size: calc(var(--unit) * var(--scale));
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1;
  white-space: nowrap;
}

.value {
  font-size: 0.875rem;
}

@media (orientation: portrait) {
  .words-scene {
    --unit: min(
      calc((100cqi - 3.5rem) / (var(--widest-line) * 0.6)),
      calc((100cqb - 9rem) / var(--stacked-lines))
    );
  }

  .word {
    white-space: pre-line;
  }
}

/* The title stands beside the words here, and takes `--beside` of the width. */
@media (orientation: landscape) and (height < 32rem) {
  .words-scene {
    --unit: min(
      calc((100cqi - var(--beside) - 6rem) / (var(--widest) * 0.6)),
      calc(100cqb / var(--stacked))
    );
  }
}

@media (prefers-reduced-motion: no-preference) {
  .row {
    animation: rise 0.5s var(--ease-out) calc(var(--reveal) + (var(--count) - var(--i)) * 220ms)
      backwards;
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(1rem);
  }
}
</style>
