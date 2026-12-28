<script setup lang="ts">
import { computed } from "vue";
import { genreTally } from "@/domain/catalog/filmography";
import type { ChipOption } from "@/components/ui/ChipGroup.vue";
import FilterBar from "@/components/ui/FilterBar.vue";
import FilterChoice from "@/components/ui/FilterChoice.vue";

// Each group shows only when it can narrow the list: "seen" once the viewer has
// seen something, the type toggle when both movies and shows appear, and genre
// chips when there is more than one genre.
const props = defineProps<{
  seenCount: number;
  hasBothTypes: boolean;
  genres: ReturnType<typeof genreTally>;
}>();

const seen = defineModel<string>("seen", { required: true });
const type = defineModel<string>("type", { required: true });
const genre = defineModel<string>("genre", { required: true });

const seenOptions = computed<ChipOption[]>(() => [
  { value: "all", label: "seen or not" },
  { value: "seen", label: "seen", count: props.seenCount },
]);
const typeOptions: ChipOption[] = [
  { value: "all", label: "any type" },
  { value: "movie", label: "movies" },
  { value: "show", label: "shows" },
];
const genreOptions = computed<ChipOption[]>(() => [
  { value: "", label: "any genre" },
  ...props.genres.map((g) => ({ value: g.genre, label: g.genre, count: g.count })),
]);
</script>

<template>
  <FilterBar v-if="seenCount || hasBothTypes || genres.length > 1">
    <FilterChoice v-if="seenCount" v-model="seen" label="seen" :options="seenOptions" />
    <FilterChoice v-if="hasBothTypes" v-model="type" label="type" :options="typeOptions" />
    <FilterChoice v-if="genres.length > 1" v-model="genre" label="genre" :options="genreOptions" />
  </FilterBar>
</template>
