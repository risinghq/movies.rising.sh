<script setup lang="ts">
import { computed } from "vue";
import PageSection from "@/components/ui/PageSection.vue";
import type { WrappedBucket, WrappedShape } from "@/domain/insights/wrapped";
import { MONTHS, peakOf, plural, WEEKDAYS } from "./format";
import Histogram from "./Histogram.vue";

/** When a year was watched, and what it was made of. A chart with nothing to compare is left out. */
const props = defineProps<{ shape: WrappedShape }>();

const MIN_WEEKDAYS = 3;

const filled = (buckets: WrappedBucket[]) => buckets.filter(({ count }) => count > 0).length;

type Chart = {
  buckets: WrappedBucket[];
  unit: string;
  peak: number;
  title: string;
  hint?: string;
};

function chartOf(buckets: WrappedBucket[], unit: string, titleAt: (peak: number) => string): Chart {
  const peak = peakOf(buckets.map(({ count }) => count));
  return { buckets, unit, peak, title: titleAt(peak) };
}

const timing = computed((): Chart[] => {
  const { months, weekdays } = props.shape;
  return [
    filled(months) > 1 &&
      chartOf(months, "days", (peak) => `${MONTHS[peak]} was the busiest month`),
    filled(weekdays) >= MIN_WEEKDAYS &&
      chartOf(weekdays, "days", (peak) => `mostly on ${WEEKDAYS[peak]}s`),
  ].filter((chart) => chart !== false);
});

const makeup = computed((): Chart[] => {
  const { scores, decades, unrated } = props.shape;
  const skipped = unrated > 0 ? `${plural(unrated, "title")} went unrated.` : undefined;
  return [
    filled(scores) > 1 && {
      ...chartOf(
        scores,
        "titles",
        (peak) => `most scores land between ${peak * 10 + 1} and ${peak * 10 + 10}`,
      ),
      hint: skipped,
    },
    decades.length > 1 && {
      ...chartOf(decades, "titles", (peak) => `mostly made in the ${decades[peak]?.label}`),
      buckets: decades.map((decade) => ({ ...decade, label: decade.label.slice(2) })),
    },
  ].filter((chart) => chart !== false);
});

const rows = computed(() => [timing.value, makeup.value].filter(({ length }) => length > 0));
</script>

<template>
  <div v-for="(charts, row) in rows" :key="row" class="year-pair">
    <PageSection v-for="chart in charts" :key="chart.title" :title="chart.title" :hint="chart.hint">
      <Histogram :buckets="chart.buckets" :unit="chart.unit" :peak="chart.peak" />
    </PageSection>
  </div>
</template>
