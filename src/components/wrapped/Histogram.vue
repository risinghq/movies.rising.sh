<script setup lang="ts">
import { computed } from "vue";
import type { WrappedBucket } from "@/domain/insights/wrapped";

// `peak` marks one bar and dims the rest; `tint` colours the bars.
const props = withDefaults(
  defineProps<{
    buckets: WrappedBucket[];
    unit: string;
    peak?: number;
    tint?: string;
    heightClass?: string;
  }>(),
  { peak: -1, tint: undefined, heightClass: "h-32" },
);

const top = computed(() => Math.max(1, ...props.buckets.map((bucket) => bucket.count)));

function barStyle(count: number, index: number) {
  const height = count <= 0 ? 0 : Math.max(6, Math.round((count / top.value) * 100));
  return {
    height: `${height}%`,
    background: props.tint,
    opacity: props.peak >= 0 && index !== props.peak ? 0.35 : 1,
  };
}
</script>

<template>
  <ol class="flex items-end gap-1" :class="props.heightClass" role="list">
    <li
      v-for="(bucket, index) in props.buckets"
      :key="bucket.label"
      class="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
      :title="`${bucket.label}: ${bucket.count} ${props.unit}`"
    >
      <span class="text-[0.6rem] font-mono text-fg-subtle">
        {{ bucket.count > 0 ? bucket.count : "" }}
      </span>
      <div
        class="bar w-full rounded-sm"
        :class="props.tint ? '' : 'bg-accent/80'"
        :style="barStyle(bucket.count, index)"
      />
      <span class="text-[0.6rem] font-mono text-fg-subtle">{{ bucket.label }}</span>
    </li>
  </ol>
</template>

<style scoped>
.bar {
  transform-origin: bottom;
  animation: grow 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes grow {
  from {
    transform: scaleY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .bar {
    animation: none;
  }
}
</style>
