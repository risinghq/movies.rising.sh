<script setup lang="ts">
import ChipGroup from "@/components/ui/ChipGroup.vue";
import type { MediaLayout } from "@/composables/useLayoutPreference";

const layout = defineModel<MediaLayout>({ default: "grid" });

const options = [
  { value: "grid", icon: "i-lucide:layout-grid", label: "grid view" },
  { value: "list", icon: "i-lucide:list", label: "list view" },
] as const;
</script>

<template>
  <ChipGroup v-model="layout" :options="options" label="layout" />
</template>
