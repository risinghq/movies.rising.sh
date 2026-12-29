<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import MediaCollection from "@/components/media/MediaCollection.vue";
import LibraryEntry from "@/components/media/LibraryEntry.vue";
import LayoutToggle from "@/components/ui/LayoutToggle.vue";
import type { ChipOption } from "@/components/ui/ChipGroup.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import PaletteKey from "@/components/ui/PaletteKey.vue";
import FilterBar from "@/components/ui/FilterBar.vue";
import FilterChoice from "@/components/ui/FilterChoice.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import { useViewChoice } from "@/composables/useViewChoice";
import {
  ANY,
  countValues,
  FILM_LENGTHS,
  filterLibrary,
  type FilterFacet,
  type GenresById,
  type LibraryFilter,
} from "@/shared/library-filter";
import { LIBRARY_STATUSES, statusLabel } from "@/shared/library-status";
import type { LibraryEntryWithProgress } from "@/domain/tracking/library-entries";
import type { RatingSystem } from "@/domain/rating";
import type { EntryUpdate } from "@/composables/useTracking";
import type { ChoiceValue } from "@/shared/view-choices";

const props = defineProps<{
  entries: LibraryEntryWithProgress[];
  genres: GenresById;
  ratingSystem: RatingSystem;
  /** The list as this browser left it. */
  view: {
    layout: ChoiceValue<"library-layout">;
    status: ChoiceValue<"library-status">;
    type: ChoiceValue<"library-type">;
    sort: ChoiceValue<"library-sort">;
  };
}>();

const localEntries = ref([...props.entries]);
const layout = useViewChoice("library-layout", props.view.layout);

const filterStatus = useViewChoice("library-status", props.view.status);
const filterType = useViewChoice("library-type", props.view.type);
// These three answer what to watch tonight, so a new visit starts without them.
const filterGenre = ref(ANY);
const filterDecade = ref(ANY);
const filterLength = ref(ANY);

const filter = computed<LibraryFilter>(() => ({
  status: filterStatus.value,
  type: filterType.value,
  genre: filterGenre.value,
  decade: filterDecade.value,
  length: filterLength.value,
}));

function showEverything() {
  filterStatus.value = "all";
  filterType.value = "all";
  filterGenre.value = ANY;
  filterDecade.value = ANY;
  filterLength.value = ANY;
}

const sortKey = useViewChoice("library-sort", props.view.sort);

const sortOptions: ChipOption<ChoiceValue<"library-sort">>[] = [
  { value: "updated", label: "recent" },
  { value: "title", label: "title" },
  { value: "rating", label: "rating" },
  { value: "status", label: "status" },
];

const typeOptions: ChipOption<ChoiceValue<"library-type">>[] = [
  { value: "all", label: "any type" },
  { value: "movie", label: "movies" },
  { value: "show", label: "shows" },
];

// The counts of a filter follow the other filters, so each choice says what it would show.
const countsOf = (facet: FilterFacet) =>
  countValues(localEntries.value, filter.value, props.genres, facet);

const statusOptions = computed<ChipOption<ChoiceValue<"library-status">>[]>(() => {
  const { total, counts } = countsOf("status");
  const statuses = LIBRARY_STATUSES.filter((status) => counts.has(status)).map((status) => ({
    value: status,
    status,
    label: statusLabel(status),
    count: counts.get(status),
  }));
  return [{ value: "all", label: "any status", count: total }, ...statuses];
});

const genreOptions = computed<ChipOption[]>(() => {
  const genres = [...countsOf("genre").counts].sort(([a], [b]) => a.localeCompare(b));
  return [
    { value: ANY, label: "any genre" },
    ...genres.map(([value, count]) => ({ value, label: value.toLowerCase(), count })),
  ];
});

const decadeOptions = computed<ChipOption[]>(() => {
  const decades = [...countsOf("decade").counts].sort(([a], [b]) => b.localeCompare(a));
  return [
    { value: ANY, label: "any decade" },
    ...decades.map(([value, count]) => ({ value, label: value, count })),
  ];
});

const lengthOptions = computed<ChipOption[]>(() => {
  const { counts } = countsOf("length");
  return [
    { value: ANY, label: "any length" },
    ...FILM_LENGTHS.filter(({ value }) => counts.has(value)).map((length) => ({
      ...length,
      count: counts.get(length.value),
    })),
  ];
});

const statusOrder: Record<string, number> = {
  watching: 0,
  planned: 1,
  completed: 2,
  paused: 3,
  dropped: 4,
};

const filteredEntries = computed(() => {
  const entries = filterLibrary(localEntries.value, filter.value, props.genres);

  return entries.sort((a, b) => {
    if (sortKey.value === "title") return a.media.title.localeCompare(b.media.title);
    if (sortKey.value === "rating") return (b.score100 ?? -1) - (a.score100 ?? -1);
    if (sortKey.value === "status")
      return (statusOrder[a.status] ?? 99) - (statusOrder[b.status] ?? 99);
    return b.updatedAt - a.updatedAt;
  });
});

// A full library is hundreds of tracked cards; rendering them all at once kept
// the page blank for seconds. 48 fills whole rows at every grid width.
const PAGE_SIZE = 48;
const shownCount = ref(PAGE_SIZE);
watch([filter, sortKey], () => {
  shownCount.value = PAGE_SIZE;
});
const shownEntries = computed(() => filteredEntries.value.slice(0, shownCount.value));
const hiddenCount = computed(() => filteredEntries.value.length - shownEntries.value.length);

function onEntryUpdate(update: EntryUpdate) {
  const entry = localEntries.value.find((item) => item.id === update.id);
  if (entry) {
    entry.filedStatus = update.filedStatus;
    entry.status = update.status;
    entry.score100 = update.score100;
    entry.watchedEpisodeCount = update.watchedEpisodeCount;
    entry.updatedAt = update.updatedAt;
  }
}
</script>

<template>
  <section class="flex flex-col gap-5">
    <!-- Sort and layout arrange the list, so they sit with the heading; the filters
         below decide what is in it. -->
    <div class="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-3 sm:gap-x-4">
      <SectionTitle>
        library
        <span class="ml-1 text-fg-subtle">({{ filteredEntries.length }})</span>
      </SectionTitle>
      <div class="flex items-center gap-1.5">
        <span class="text-xs font-mono text-fg-subtle max-sm:hidden" aria-hidden="true">sort</span>
        <FilterChoice
          v-model="sortKey"
          label="sort by"
          icon="i-lucide:arrow-up-down"
          icon-only
          :options="sortOptions"
        />
      </div>
      <LayoutToggle v-model="layout" />
      <FilterBar class="col-span-3">
        <FilterChoice v-model="filterType" label="type" :options="typeOptions" />
        <FilterChoice v-model="filterStatus" label="status" :options="statusOptions" />
        <div class="contents sm:(flex flex-wrap gap-2)">
          <FilterChoice v-model="filterGenre" menu label="genre" :options="genreOptions" />
          <FilterChoice v-model="filterDecade" menu label="decade" :options="decadeOptions" />
          <FilterChoice
            v-if="lengthOptions.length > 1"
            v-model="filterLength"
            menu
            label="length"
            :options="lengthOptions"
          />
        </div>
      </FilterBar>
    </div>

    <EmptyState
      v-if="filteredEntries.length === 0"
      icon="i-lucide:inbox"
      title="nothing here with these filters"
    >
      press <PaletteKey /> to find a title and start tracking.
      <template #actions>
        <Button @click="showEverything">show everything</Button>
      </template>
    </EmptyState>

    <MediaCollection v-else :layout="layout">
      <LibraryEntry
        v-for="entry in shownEntries"
        :key="entry.id"
        :layout="layout"
        :id="entry.id"
        :media-id="entry.media.id"
        :title="entry.media.title"
        :media-type="entry.media.mediaType"
        :poster-path="entry.media.posterPath"
        :release-date="entry.media.releaseDate"
        :vote-average="entry.media.voteAverage"
        :slug="entry.media.slug"
        :status="entry.status"
        :filed-status="entry.filedStatus"
        :score100="entry.score100"
        :watched-episode-count="entry.watchedEpisodeCount"
        :episode-total="entry.media.episodeCount"
        :rating-system="ratingSystem"
        @update="onEntryUpdate"
      />
    </MediaCollection>

    <Button v-if="hiddenCount > 0" class="self-center" @click="shownCount += PAGE_SIZE">
      show more <span class="text-fg-subtle">({{ hiddenCount }} left)</span>
    </Button>
  </section>
</template>
