<script setup lang="ts">
import { computed } from "vue";
import type { WrappedBucket } from "@/domain/insights/wrapped";

const props = defineProps<{ buckets: WrappedBucket[]; unit: string }>();

const peak = computed(() => Math.max(1, ...props.buckets.map((bucket) => bucket.count)));

function barHeight(count: number): string {
  if (count <= 0) return "0%";
  return `${Math.max(6, Math.round((count / peak.value) * 100))}%`;
}
</script>

<template>
  <ol class="flex h-32 items-end gap-1" role="list">
    <li
      v-for="bucket in props.buckets"
      :key="bucket.label"
      class="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
      :title="`${bucket.label}: ${bucket.count} ${props.unit}`"
    >
      <span class="text-[0.6rem] font-mono text-fg-subtle">
        {{ bucket.count > 0 ? bucket.count : "" }}
      </span>
      <div class="w-full rounded-sm bg-accent/80" :style="{ height: barHeight(bucket.count) }" />
      <span class="text-[0.6rem] font-mono text-fg-subtle">{{ bucket.label }}</span>
    </li>
  </ol>
</template>
