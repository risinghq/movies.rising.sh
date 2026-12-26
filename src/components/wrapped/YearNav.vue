<script setup lang="ts">
import { computed } from "vue";
import ChipGroup from "@/components/ui/ChipGroup.vue";
import type { RecapYear } from "@/domain/recaps";

const props = defineProps<{
  username: string;
  items: RecapYear[];
  year?: number;
}>();

const openYears = computed(() =>
  props.items
    .filter((item) => item.access === "open")
    .map(({ year }) => ({
      value: String(year),
      label: String(year),
      href: `/u/${props.username}/${year}`,
    })),
);
const lockedYears = computed(() => props.items.filter((item) => item.access === "locked"));
</script>

<template>
  <nav
    v-if="props.items.length > 0"
    class="flex flex-wrap items-center gap-x-2 font-mono text-xs"
    aria-label="recap years"
  >
    <span class="text-fg-subtle">wrapped</span>
    <span
      v-for="item in lockedYears"
      :key="item.year"
      class="inline-flex items-center gap-1 px-1 text-fg-subtle"
      :title="`${item.year} wrapped unlocks December 1`"
    >
      <span class="i-lucide:lock size-3" aria-hidden="true" />
      {{ item.year }}
    </span>
    <ChipGroup
      v-if="openYears.length > 0"
      class="flex-wrap"
      :model-value="String(props.year)"
      :options="openYears"
      label="years"
    />
  </nav>
</template>
