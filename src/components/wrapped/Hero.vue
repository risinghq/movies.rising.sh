<script setup lang="ts">
import { computed } from "vue";
import type { WrappedSummary } from "@/domain/insights/wrapped";
import { againstLastYear, formatDay, formatHours, formatNumber, formatShare } from "./format";

const props = defineProps<{ wrapped: WrappedSummary }>();

// "367h" splits into the figure and its unit so the unit can sit quieter.
const hours = computed(() => formatHours(props.wrapped.totalMinutes));
const figure = computed(() => hours.value.slice(0, -1));

const dek = computed(() => {
  const topGenre = props.wrapped.topGenres[0];
  const days = props.wrapped.watchDays;
  const parts = [`on screen across ${days} ${days === 1 ? "day" : "days"}.`];
  const change = againstLastYear(props.wrapped);
  if (change) parts.push(change);
  if (topGenre) parts.push(`${topGenre.name} kept pulling you back in.`);
  return parts.join(" ");
});

const split = computed(() => props.wrapped.formatBreakdown.filter((format) => format.share > 0));

const ledger = computed(() => {
  const { busiestDay, longestStreak, totalWatchCount, watchDays } = props.wrapped;
  const rows = [
    { label: "sessions", value: formatNumber(totalWatchCount) },
    { label: "watch days", value: formatNumber(watchDays) },
    { label: "longest streak", value: `${longestStreak} ${longestStreak === 1 ? "day" : "days"}` },
  ];
  if (busiestDay) {
    rows.push({
      label: "busiest day",
      value: `${formatDay(busiestDay.date)} · ${formatHours(busiestDay.minutes)}`,
    });
  }
  return rows;
});
</script>

<template>
  <section class="flex flex-col gap-6 border-b border-border pb-10">
    <p class="text-xs font-mono text-fg-muted">{{ wrapped.year }} wrapped · year to date</p>

    <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-end">
      <div class="flex flex-col gap-5">
        <h1 class="font-mono font-bold leading-none tabular-nums text-7xl sm:text-9xl">
          {{ figure }}<span class="text-fg-subtle">h</span>
        </h1>
        <p class="max-w-xl text-base leading-relaxed text-fg-muted">{{ dek }}</p>

        <div v-if="split.length > 0" class="flex max-w-xl flex-col gap-2">
          <div class="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
            <span
              v-for="(format, index) in split"
              :key="format.mediaType"
              class="h-full"
              :class="index === 0 ? 'bg-accent' : 'bg-accent/35'"
              :style="{ flexGrow: format.share }"
            />
          </div>
          <p class="flex gap-4 text-xs font-mono text-fg-subtle">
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
          <dd class="text-fg tabular-nums">{{ row.value }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
