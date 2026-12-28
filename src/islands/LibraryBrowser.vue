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
import { LIBRARY_STATUSES, LIBRARY_STATUS_LABELS } from "@/shared/library-status";
import type { LibraryEntryWithProgress } from "@/domain/tracking/library-entries";
import type { RatingSystem } from "@/domain/rating";
import type { EntryUpdate } from "@/composables/useTracking";
import type { ChoiceValue } from "@/shared/view-choices";

const props = defineProps<{
  entries: LibraryEntryWithProgress[];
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

function showEverything() {
  filterStatus.value = "all";
  filterType.value = "all";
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

// Status counts follow the type filter, so each chip says what it would show.
// An empty status is left out unless it is the one selected.
const statusOptions = computed<ChipOption<ChoiceValue<"library-status">>[]>(() => {
  const ofType = localEntries.value.filter(
    (e) => filterType.value === "all" || e.media.mediaType === filterType.value,
  );
  const statuses = LIBRARY_STATUSES.map((status) => ({
    value: status,
    label: LIBRARY_STATUS_LABELS[status],
    count: ofType.filter((e) => e.status === status).length,
  })).filter((opt) => opt.count > 0 || opt.value === filterStatus.value);
  return [{ value: "all", label: "any status", count: ofType.length }, ...statuses];
});

const statusOrder: Record<string, number> = {
  watching: 0,
  planned: 1,
  completed: 2,
  paused: 3,
  dropped: 4,
};

const filteredEntries = computed(() => {
  let entries = localEntries.value;

  if (filterStatus.value !== "all") {
    entries = entries.filter((e) => e.status === filterStatus.value);
  }
  if (filterType.value !== "all") {
    entries = entries.filter((e) => e.media.mediaType === filterType.value);
  }

  return [...entries].sort((a, b) => {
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
watch([filterStatus, filterType, sortKey], () => {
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
         below decide what is in it. On a phone, sort joins the filters. -->
    <div
      class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 sm:(grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4)"
    >
      <SectionTitle>
        library
        <span class="ml-1 text-fg-subtle">({{ filteredEntries.length }})</span>
      </SectionTitle>
      <div class="col-start-2 row-start-2 flex items-center self-start gap-1.5 sm:row-start-1">
        <span class="text-xs font-mono text-fg-subtle max-sm:hidden" aria-hidden="true">sort</span>
        <FilterChoice
          v-model="sortKey"
          label="sort by"
          icon="i-lucide:arrow-up-down"
          :options="sortOptions"
        />
      </div>
      <LayoutToggle
        v-model="layout"
        class="col-start-2 row-start-1 justify-self-end sm:col-start-3"
      />
      <FilterBar class="row-start-2 sm:col-span-3">
        <FilterChoice v-model="filterType" label="type" :options="typeOptions" />
        <FilterChoice v-model="filterStatus" label="status" :options="statusOptions" />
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
