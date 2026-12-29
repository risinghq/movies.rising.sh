<script setup lang="ts">
import { computed } from "vue";
import type { WrappedBucket } from "@/domain/insights/wrapped";
import type { Unit } from "../format";
import { peakLabel, peaksOf } from "../peaks";

/** Tall bars over the rest of the screen. Only the highest ones show their number. */
const props = defineProps<{ buckets: WrappedBucket[]; unit: Unit }>();

const peaks = computed(() => peaksOf(props.buckets));

const bars = computed(() => {
  const highest = Math.max(1, ...props.buckets.map(({ count }) => count));
  return props.buckets.map((bucket) => ({ ...bucket, share: bucket.count / highest }));
});
</script>

<template>
  <ol class="bars-scene">
    <li
      v-for="({ label, count, share }, index) in bars"
      :key="label"
      class="bucket"
      :class="{ peak: peaks.includes(index) }"
      :style="{ '--share': share, '--i': index }"
    >
      <span class="count">{{ peakLabel(count, unit, peaks.length) }}</span>
      <span class="bar" />
      <span class="label">{{ label }}</span>
    </li>
  </ol>
</template>

<style scoped>
.bars-scene {
  display: grid;
  container-type: size;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  grid-template-rows: minmax(0, 1fr);
  gap: clamp(0.25rem, 1cqi, 1rem);
}

.bucket {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: end;
  gap: 0.5rem;
  font-size: clamp(0.75rem, 2cqi, 1.125rem);
  white-space: nowrap;
}

.bar {
  inline-size: 100%;
  min-block-size: 2px;
  block-size: calc(var(--share) * (100cqb - 5rem));
  border-radius: 0.375rem;
  background: currentColor;
  opacity: 0.3;
}

.peak {
  font-weight: 700;
}

.peak .bar {
  opacity: 1;
}

/* The other numbers stay for a screen reader. */
.bucket:not(.peak) .count {
  position: absolute;
  overflow: hidden;
  inline-size: 1px;
  block-size: 1px;
  clip-path: inset(50%);
}

@media (prefers-reduced-motion: no-preference) {
  .bar {
    transform-origin: bottom;
    animation: grow 0.6s var(--ease-out) calc(500ms + var(--i) * 110ms) backwards;
  }

  .count {
    animation: show 0.4s var(--ease-out) var(--reveal) backwards;
  }
}

@keyframes show {
  from {
    opacity: 0;
  }
}

@keyframes grow {
  from {
    transform: scaleY(0);
  }
}
</style>
