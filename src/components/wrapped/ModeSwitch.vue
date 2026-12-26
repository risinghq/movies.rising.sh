<script setup lang="ts">
import { computed } from "vue";
import ChipGroup from "@/components/ui/ChipGroup.vue";

const props = defineProps<{ username: string; year: number; mode: "overview" | "story" }>();

const modes = computed(() => {
  const overview = `/u/${props.username}/${props.year}`;
  return [
    { value: "overview", label: "overview", href: overview },
    { value: "story", label: "story", href: `${overview}/story` },
  ] as const;
});
</script>

<template>
  <ChipGroup :model-value="props.mode" :options="modes" label="wrapped mode" />
</template>
