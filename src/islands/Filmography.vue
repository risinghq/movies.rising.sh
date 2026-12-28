<script setup lang="ts">
import { computed, ref } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import FilmographyFilters from "@/components/person/FilmographyFilters.vue";
import FilmographySection from "@/components/person/FilmographySection.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import { useUrlState } from "@/composables/useUrlState";
import {
  filterFilmography,
  genreTally,
  NO_FILTER,
  parseFilmographyFilter,
  type FilmographyFilter,
  type FilmographySectionView,
} from "@/domain/catalog/filmography";

const props = defineProps<{
  sections: FilmographySectionView[];
  /** The filter of the page's address. */
  initial: FilmographyFilter;
}>();

const seen = ref<string>(props.initial.seen);
const type = ref<string>(props.initial.type);
const genre = ref(props.initial.genre);
useUrlState({ seen, type, genre }, NO_FILTER);

const filter = computed(() =>
  parseFilmographyFilter({ seen: seen.value, type: type.value, genre: genre.value }),
);
const isFiltered = computed(
  () => filter.value.seen !== "all" || filter.value.type !== "all" || filter.value.genre !== "",
);

const allItems = computed(() => props.sections.flatMap((section) => section.items));
const seenCount = computed(
  () => new Set(allItems.value.filter((item) => item.seen).map((item) => item.slug)).size,
);
const hasBothTypes = computed(
  () => new Set(allItems.value.map((item) => item.mediaType)).size > 1,
);
const genres = computed(() => genreTally(props.sections));

const shownSections = computed(() => filterFilmography(props.sections, filter.value));
// Two-row previews only help when several departments compete for the page.
const isClamped = computed(() => !isFiltered.value && shownSections.value.length > 1);

function clearFilters() {
  seen.value = NO_FILTER.seen;
  type.value = NO_FILTER.type;
  genre.value = NO_FILTER.genre;
}
</script>

<template>
  <FilmographyFilters
    v-model:seen="seen"
    v-model:type="type"
    v-model:genre="genre"
    :seen-count="seenCount"
    :has-both-types="hasBothTypes"
    :genres="genres"
  />

  <FilmographySection
    v-for="section in shownSections"
    :key="`${seen}-${type}-${genre}-${section.department}`"
    v-bind="section"
    :clamped="isClamped"
  />

  <EmptyState
    v-if="isFiltered && !shownSections.length"
    icon="i-lucide:list-filter"
    title="nothing matches these filters"
  >
    <template #actions>
      <Button @click="clearFilters">clear filters</Button>
    </template>
  </EmptyState>
</template>
