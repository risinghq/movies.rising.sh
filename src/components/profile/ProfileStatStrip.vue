<script setup lang="ts">
import { computed } from "vue";
import type { ProfileStats } from "@/domain/insights/profile";
import { countText } from "@/shared/voices";

const props = defineProps<{
  stats: ProfileStats;
  averageScore: string | null;
}>();

const items = computed(() => {
  const { byFormat, watchDays } = props.stats;
  const facts = [
    { value: byFormat.movie.tracked, label: byFormat.movie.tracked === 1 ? "movie" : "movies" },
    { value: byFormat.show.tracked, label: byFormat.show.tracked === 1 ? "show" : "shows" },
    { value: watchDays, label: watchDays === 1 ? "watch day" : "watch days" },
  ];

  if (props.averageScore === null) return facts;
  return [...facts, { value: props.averageScore, label: "average score" }];
});
</script>

<template>
  <ul class="flex flex-wrap items-baseline gap-x-5 gap-y-1 font-mono text-xs sm:text-[0.8125rem]">
    <li v-for="item in items" :key="item.label" class="flex items-baseline gap-1.5">
      <span class="text-fg tabular-nums">{{ item.value }}</span>
      <span class="text-fg-subtle">{{ item.label }}</span>
    </li>
  </ul>
</template>
