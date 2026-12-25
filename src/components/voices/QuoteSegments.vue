<script setup lang="ts">
import type { QuoteSequence } from "@/composables/useQuoteSequence";

const props = defineProps<{ sequence: QuoteSequence }>();

/** How much of a quote has played, from 0 to 1. */
function playedPart(position: number): number {
  if (position === props.sequence.index) return props.sequence.progress;
  return position < props.sequence.index ? 1 : 0;
}
</script>

<template>
  <div class="segments" aria-hidden="true">
    <span
      v-for="position in sequence.count"
      :key="position"
      class="segment"
      :style="{ '--played': playedPart(position - 1) }"
    />
  </div>
</template>

<style scoped>
.segments {
  display: flex;
  flex: 1;
  /* Narrower where the bar is short, so many quotes still read as a line. */
  gap: min(0.25rem, 1.2%);
}

.segment {
  flex: 1;
  overflow: hidden;
  block-size: 3px;
  border-radius: 2px;
  background: color-mix(in oklab, var(--fg) 20%, transparent);
}

.segment::before {
  display: block;
  block-size: 100%;
  background: var(--fg);
  content: "";
  transform: scaleX(var(--played));
  transform-origin: left;
}
</style>
