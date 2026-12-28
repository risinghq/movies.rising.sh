<script setup lang="ts">
import { computed } from "vue";
import { plural, type Unit } from "./format";
import { peaksOf } from "./peaks";

/** One bar for each bucket. The highest ones stand out from the others. */
const props = defineProps<{
  buckets: readonly { label: string; count: number }[];
  unit: Unit;
}>();

const peaks = computed(() => peaksOf(props.buckets));

const bars = computed(() => {
  const highest = Math.max(1, ...props.buckets.map(({ count }) => count));
  return props.buckets.map(({ label, count }) => ({ label, count, share: count / highest }));
});
</script>

<template>
  <ol class="histogram">
    <li
      v-for="({ label, count, share }, index) in bars"
      :key="label"
      class="bucket"
      :class="{ peak: peaks.includes(index) }"
      :title="`${label}: ${plural(count, ...unit)}`"
    >
      <span v-if="count > 0">{{ count }}</span>
      <span class="bar" :style="{ '--share': share }" />
      <span>{{ label }}</span>
    </li>
  </ol>
</template>

<style scoped>
.histogram {
  --tallest: 7rem;

  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 0.25rem;
  color: var(--fg-muted);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
  line-height: 1.25;
}

.bucket {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: end;
  gap: 0.375rem;
}

.bar {
  inline-size: 100%;
  min-block-size: 2px;
  block-size: calc(var(--share) * var(--tallest));
  border-radius: 0.25rem;
  background: var(--accent-fill);
  opacity: 0.35;
}

.peak {
  color: var(--fg);
  font-weight: 700;
}

.peak .bar {
  opacity: 1;
}

@media (prefers-reduced-motion: no-preference) {
  .bar {
    transform-origin: bottom;
    animation: grow 0.6s var(--ease-out) backwards;
  }
}

@keyframes grow {
  from {
    transform: scaleY(0);
  }
}
</style>
