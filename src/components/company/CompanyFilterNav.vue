<script setup lang="ts">
import { computed } from "vue";
import type { CompanyFilter } from "@/shared/company";
import ChipGroup, { type ChipOption } from "@/components/ui/ChipGroup.vue";
import FilterBar from "@/components/ui/FilterBar.vue";

// Each filter is its own URL, so the chips are links and the server loads the list.
const props = defineProps<{ filter: CompanyFilter; href: (filter: CompanyFilter) => string }>();

const options = computed<ChipOption<CompanyFilter>[]>(() =>
  (
    [
      ["all", "movies + shows"],
      ["movie", "movies"],
      ["show", "shows"],
    ] as const
  ).map(([value, label]) => ({ value, label, href: props.href(value) })),
);
</script>

<template>
  <FilterBar>
    <ChipGroup :model-value="filter" label="type" :options="options" />
  </FilterBar>
</template>
