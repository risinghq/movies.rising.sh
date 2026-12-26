<script setup lang="ts">
import { computed } from "vue";
import type { WrappedSummary } from "@/domain/insights/wrapped";
import PageTitle from "@/components/ui/PageTitle.vue";
import { countText } from "@/shared/voices";
import {
  againstLastYear,
  formatDay,
  formatHours,
  formatMetric,
  formatNumber,
  formatShare,
} from "./format";

const props = defineProps<{ wrapped: WrappedSummary }>();

// The unit sits quieter than the figure. Without known runtimes the year is counted in watches.
const headline = computed(() => {
  const { totalMinutes, totalWatchCount } = props.wrapped;
  if (totalMinutes > 0) return { figure: formatHours(totalMinutes).slice(0, -1), unit: "h" };
  return {
    figure: formatNumber(totalWatchCount),
    unit: totalWatchCount === 1 ? " watch" : " watches",
  };
});

const dek = computed(() => {
  const topGenre = props.wrapped.topGenres[0];
  const change = againstLastYear(props.wrapped);
  return [
    `on screen across ${countText(props.wrapped.watchDays, "day")}.`,
    change,
    topGenre && `${topGenre.name.toLowerCase()} kept pulling you back in.`,
  ]
    .filter(Boolean)
    .join(" ");
});

const split = computed(() => props.wrapped.formatBreakdown.filter((format) => format.share > 0));

const ledger = computed(() => {
  const { busiestDay, longestStreak, totalWatchCount, watchDays } = props.wrapped;
  const rows = [
    { label: "sessions", value: formatNumber(totalWatchCount) },
    { label: "watch days", value: formatNumber(watchDays) },
    { label: "longest streak", value: countText(longestStreak, "day") },
  ];
  if (busiestDay) {
    rows.push({
      label: "busiest day",
      value: `${formatDay(busiestDay.date)}, ${formatMetric(busiestDay.minutes, busiestDay.watchCount)}`,
    });
  }
  return rows;
});
</script>

<template>
  <section class="flex flex-col gap-6">
    <PageTitle>{{ wrapped.year }} wrapped</PageTitle>

    <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-end">
      <div class="flex flex-col gap-5">
        <p class="font-mono text-6xl font-semibold leading-none tabular-nums text-fg sm:text-8xl">
          {{ headline.figure }}<span class="text-fg-subtle">{{ headline.unit }}</span>
        </p>
        <p class="max-w-xl font-mono text-sm leading-relaxed text-fg-muted">{{ dek }}</p>

        <div v-if="split.length > 1" class="flex max-w-xl flex-col gap-2">
          <div class="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
            <span
              v-for="(format, index) in split"
              :key="format.mediaType"
              class="h-full"
              :class="index === 0 ? 'bg-accent' : 'bg-accent/35'"
              :style="{ flexGrow: format.share }"
            />
          </div>
          <p class="flex gap-4 font-mono text-xs text-fg-subtle">
            <span v-for="format in split" :key="format.mediaType">
              {{ formatShare(format.share) }} {{ format.label }}
            </span>
          </p>
        </div>
      </div>

      <dl class="flex flex-col divide-y divide-border font-mono text-sm">
        <div
          v-for="row in ledger"
          :key="row.label"
          class="flex items-baseline justify-between gap-4 py-3 first:pt-0"
        >
          <dt class="text-fg-subtle">{{ row.label }}</dt>
          <dd class="text-right text-fg tabular-nums">{{ row.value }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
