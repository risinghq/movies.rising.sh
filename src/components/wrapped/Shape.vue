<script setup lang="ts">
import { computed } from "vue";
import type { WrappedShape } from "@/domain/insights/wrapped";
import PageSection from "@/components/ui/PageSection.vue";
import Histogram from "./Histogram.vue";

const props = defineProps<{ shape: WrappedShape }>();

const scoreHint = computed(() => {
  const { unrated } = props.shape;
  return unrated > 0
    ? `titles by score, in tens. ${unrated} unrated.`
    : "titles by score, in tens.";
});
</script>

<template>
  <div class="grid gap-10 lg:grid-cols-2">
    <PageSection
      v-if="shape.scores.some((bucket) => bucket.count > 0)"
      title="how you rate"
      :hint="scoreHint"
    >
      <Histogram :buckets="shape.scores" unit="titles" />
    </PageSection>

    <PageSection
      v-if="shape.decades.length > 1"
      title="when it was made"
      hint="titles by release decade."
    >
      <Histogram :buckets="shape.decades" unit="titles" />
    </PageSection>

    <PageSection title="your week" hint="days you watched, by weekday.">
      <Histogram :buckets="shape.weekdays" unit="days" />
    </PageSection>

    <PageSection title="your year" hint="days you watched, by month.">
      <Histogram :buckets="shape.months" unit="days" />
    </PageSection>
  </div>
</template>
