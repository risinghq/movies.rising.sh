<script setup lang="ts">
import { computed } from "vue";
import type { DayPartPattern, GenreTiming, Phase, WeekdayPattern } from "@/domain/insights/mirror";
import PageSection from "@/components/ui/PageSection.vue";
import Histogram from "@/components/wrapped/Histogram.vue";

const props = defineProps<{
  weekday: WeekdayPattern;
  dayPart: DayPartPattern;
  genreTiming: GenreTiming;
  phase: Phase | null;
}>();

// Avoid rendering timing claims until the sample has enough watches.
const MIN_WATCHES = 7;
const NIGHT_OWL_SHARE = 0.3;
const WEEKEND_SHARE = 0.6;
const WEEKNIGHT_SHARE = 0.25;

const hasPattern = computed(
  () => props.weekday.totalWatches >= MIN_WATCHES && props.weekday.busiest !== null,
);

const days = computed(() =>
  props.weekday.byWeekday.map((day) => ({
    label: day.label.slice(0, 3).toLowerCase(),
    count: day.watchCount,
  })),
);
const busiestDay = computed(() =>
  props.weekday.byWeekday.findIndex((day) => day.weekday === props.weekday.busiest?.weekday),
);

const headline = computed(() => {
  const { busiest, weekendShare } = props.weekday;
  if (!busiest) return "";

  if (weekendShare >= WEEKEND_SHARE) return `you watch most on ${busiest.label}s, at the weekend`;
  if (weekendShare <= WEEKNIGHT_SHARE) return `you watch most on ${busiest.label}s, on weeknights`;
  return `you watch most on ${busiest.label}s`;
});

function formatHour(hour: number) {
  const h12 = ((hour + 11) % 12) + 1;
  return `${h12}${hour < 12 ? "am" : "pm"}`;
}

const rhythm = computed(() => {
  const { peakHour, nightOwlShare } = props.dayPart;
  if (nightOwlShare >= NIGHT_OWL_SHARE) {
    return `a night owl, with ${Math.round(nightOwlShare * 100)}% of watches after midnight.`;
  }
  if (peakHour !== null) {
    return `your watches cluster around ${formatHour(peakHour)}.`;
  }
  return "";
});

const genreSplit = computed(() => {
  const { weekendGenre, weeknightGenre } = props.genreTiming;
  if (!weekendGenre || !weeknightGenre) return "";
  return `${weekendGenre.genre.toLowerCase()} on weekends, ${weeknightGenre.genre.toLowerCase()} on weeknights.`;
});

const phaseText = computed(() => {
  if (!props.phase) return "";
  return `${props.phase.label} was a ${props.phase.genre.toLowerCase()} phase, ${Math.round(props.phase.monthShare * 100)}% of that month.`;
});

const notes = computed(() =>
  [
    { icon: "i-lucide:moon", text: rhythm.value },
    { icon: "i-lucide:shuffle", text: genreSplit.value },
    { icon: "i-lucide:trending-up", text: phaseText.value },
  ].filter((note) => note.text),
);
</script>

<template>
  <PageSection v-if="hasPattern" :title="headline">
    <Histogram :buckets="days" unit="watches" :peak="busiestDay" />

    <ul v-if="notes.length > 0" class="flex flex-col gap-2 font-mono text-sm text-fg-muted">
      <li v-for="note in notes" :key="note.icon" class="flex items-baseline gap-2.5">
        <span
          :class="note.icon"
          class="size-3.5 shrink-0 translate-y-0.5 text-fg-subtle"
          aria-hidden="true"
        />
        {{ note.text }}
      </li>
    </ul>
  </PageSection>
</template>
