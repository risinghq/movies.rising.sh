<script setup lang="ts">
import { computed } from "vue";
import PageSection from "@/components/ui/PageSection.vue";
import type { WrappedBucket, WrappedShape } from "@/domain/insights/wrapped";
import { plural, type Unit } from "./format";
import Histogram from "./Histogram.vue";
import { busiestMonths, busiestWeekdays, hasPattern, peakNames, usualScores } from "./peaks";

/** When a year was watched, and what it was made of. A chart with nothing to compare is left out. */
const props = defineProps<{ shape: WrappedShape }>();

const MIN_WEEKDAYS = 3;

const filled = (buckets: WrappedBucket[]) => buckets.filter(({ count }) => count > 0).length;

type Chart = {
  buckets: WrappedBucket[];
  unit: Unit;
  title: string;
  hint?: string;
};

const DAYS: Unit = ["day", "days"];
const TITLES: Unit = ["title", "titles"];

function weekdayTitle(weekdays: WrappedBucket[]): string {
  const names = busiestWeekdays(weekdays);
  return names ? `mostly on ${names}` : "no weekday stood out";
}

function scoreTitle(scores: WrappedBucket[]): string {
  const range = usualScores(scores);
  return range ? `most scores land between ${range}` : "no score stood out";
}

function decadeTitle(decades: WrappedBucket[]): string {
  const names = peakNames(
    decades,
    decades.map(({ label }) => label),
  );
  return names ? `mostly made in the ${names}` : "no decade stood out";
}

const timing = computed((): Chart[] => {
  const { months, weekdays } = props.shape;
  return [
    filled(months) > 1 &&
      hasPattern(months) && {
        buckets: months,
        unit: DAYS,
        title: busiestMonths(months, "the"),
      },
    filled(weekdays) >= MIN_WEEKDAYS &&
      hasPattern(weekdays) && {
        buckets: weekdays,
        unit: DAYS,
        title: weekdayTitle(weekdays),
      },
  ].filter((chart) => chart !== false);
});

const makeup = computed((): Chart[] => {
  const { scores, decades, unrated } = props.shape;
  const skipped = unrated > 0 ? `${plural(unrated, "title")} went unrated.` : undefined;
  return [
    filled(scores) > 1 &&
      hasPattern(scores) && {
        buckets: scores,
        unit: TITLES,
        title: scoreTitle(scores),
        hint: skipped,
      },
    decades.length > 1 &&
      hasPattern(decades) && {
        buckets: decades.map((decade) => ({ ...decade, label: decade.label.slice(2) })),
        unit: TITLES,
        title: decadeTitle(decades),
      },
  ].filter((chart) => chart !== false);
});

const rows = computed(() => [timing.value, makeup.value].filter(({ length }) => length > 0));
</script>

<template>
  <div v-for="(charts, row) in rows" :key="row" class="year-pair">
    <PageSection v-for="chart in charts" :key="chart.title" :title="chart.title" :hint="chart.hint">
      <Histogram :buckets="chart.buckets" :unit="chart.unit" />
    </PageSection>
  </div>
</template>
