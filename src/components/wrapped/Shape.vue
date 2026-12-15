<script setup lang="ts">
import type { WrappedShape } from "@/domain/insights/wrapped";
import Histogram from "./Histogram.vue";

defineProps<{ shape: WrappedShape }>();
</script>

<template>
  <section class="grid gap-10 border-b border-border pb-10 lg:grid-cols-2">
    <div v-if="shape.scores.some((bucket) => bucket.count > 0)" class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <h2 class="text-sm font-mono text-fg-muted">how you rate</h2>
        <p class="text-sm text-fg-subtle">
          Titles by score, in tens.
          <span v-if="shape.unrated > 0">{{ shape.unrated }} unrated.</span>
        </p>
      </div>
      <Histogram :buckets="shape.scores" unit="titles" />
    </div>

    <div v-if="shape.decades.length > 1" class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <h2 class="text-sm font-mono text-fg-muted">when it was made</h2>
        <p class="text-sm text-fg-subtle">Titles by release decade.</p>
      </div>
      <Histogram :buckets="shape.decades" unit="titles" />
    </div>

    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <h2 class="text-sm font-mono text-fg-muted">your week</h2>
        <p class="text-sm text-fg-subtle">Days you watched, by weekday.</p>
      </div>
      <Histogram :buckets="shape.weekdays" unit="days" />
    </div>

    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <h2 class="text-sm font-mono text-fg-muted">your year</h2>
        <p class="text-sm text-fg-subtle">Days you watched, by month.</p>
      </div>
      <Histogram :buckets="shape.months" unit="days" />
    </div>
  </section>
</template>
