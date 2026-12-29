<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Props as SearchPage } from "../../pages/search.server";
import { useMediaSearch, type LocalResult, type RemoteResult } from "@/composables/useMediaSearch";
import SearchTitles, { type SearchItem } from "@/components/media/SearchTitles.vue";
import SearchPeople from "@/components/SearchPeople.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import ErrorText from "@/components/ui/ErrorText.vue";
import LayoutToggle from "@/components/ui/LayoutToggle.vue";
import FilterBar from "@/components/ui/FilterBar.vue";
import FilterChoice from "@/components/ui/FilterChoice.vue";
import { useViewChoice } from "@/composables/useViewChoice";
import { useUrlState } from "@/composables/useUrlState";
import { useSearchField } from "@/composables/useSearchField";

const props = defineProps<{
  query: string;
  type: string;
  sort: string;
  layout: SearchPage["layout"];
  results: SearchPage["results"];
}>();

const search = useMediaSearch({ limit: 40 });
search.query.value = props.query;
search.local.value = props.results.local;
search.remote.value = props.results.remote;
search.people.value = props.results.people;
search.remoteEnabled.value = props.results.remoteEnabled;
if (props.query) search.hasSearched.value = true;

const queryInput = useSearchField(props.query);
const layout = useViewChoice("search-layout", props.layout);
const typeFilter = ref(props.type);
const sortKey = ref(props.sort);
useUrlState({ q: queryInput, type: typeFilter, sort: sortKey }, { type: "all", sort: "relevance" });

const sortOptions = [
  { value: "relevance", label: "relevance" },
  { value: "year", label: "year" },
  { value: "rating", label: "rating" },
  { value: "title", label: "title" },
] as const;
const typeOptions = [
  { value: "all", label: "everything" },
  { value: "movie", label: "movies" },
  { value: "show", label: "shows" },
  { value: "person", label: "people" },
] as const;

// "all" previews the top people above the titles; "people" lists every one.
const PEOPLE_PREVIEW = 4;
const peopleOnly = computed(() => typeFilter.value === "person");
const people = computed(() => {
  if (peopleOnly.value) return search.people.value;
  if (typeFilter.value !== "all") return [];
  return search.people.value.slice(0, PEOPLE_PREVIEW);
});
const peopleTotal = computed(() =>
  typeFilter.value === "all" ? search.people.value.length : undefined,
);

function fromLocal(r: LocalResult): SearchItem {
  return {
    key: `l:${r.id}`,
    title: r.title,
    mediaType: r.mediaType,
    posterPath: r.posterPath ?? null,
    releaseDate: r.releaseDate ?? null,
    voteAverage: r.voteAverage ?? null,
    slug: r.slug ?? null,
    media: r.id,
    status: r.libraryStatus,
  };
}

function fromRemote(r: RemoteResult): SearchItem {
  return {
    key: `r:${r.mediaType}:${r.tmdbId}`,
    title: r.title,
    mediaType: r.mediaType,
    posterPath: r.posterPath,
    releaseDate: r.releaseDate,
    voteAverage: r.voteAverage,
    slug: r.slug,
    media: r,
    status: r.libraryStatus,
  };
}

const items = computed<SearchItem[]>(() => {
  if (peopleOnly.value) return [];
  const locals = search.local.value.map(fromLocal);
  const localIds = new Set(
    locals.map((i) => (typeof i.media === "string" ? i.media : "")).filter(Boolean),
  );
  // Drop a remote candidate already shown as a local catalog row (no double row).
  const remotes = search.remote.value
    .filter((r) => !(r.cachedMediaId && localIds.has(r.cachedMediaId)))
    .map(fromRemote);

  let all = [...locals, ...remotes];
  if (typeFilter.value !== "all") all = all.filter((i) => i.mediaType === typeFilter.value);

  const sorted = [...all];
  if (sortKey.value === "title") sorted.sort((a, b) => a.title.localeCompare(b.title));
  else if (sortKey.value === "year")
    sorted.sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""));
  else if (sortKey.value === "rating")
    sorted.sort((a, b) => (b.voteAverage ?? -1) - (a.voteAverage ?? -1));
  // Relevance preserves server order: local catalog hits first, then TMDB rank.
  return sorted;
});

const trimmed = computed(() => queryInput.value.trim());
const resultCount = computed(
  () =>
    items.value.length +
    (peopleOnly.value || typeFilter.value === "all" ? search.people.value.length : 0),
);
const hasResults = computed(() => items.value.length > 0 || people.value.length > 0);

let debounce: ReturnType<typeof setTimeout> | undefined;
watch(queryInput, (q) => {
  search.query.value = q;
  clearTimeout(debounce);
  if (!q.trim()) {
    search.clear();
    return;
  }
  debounce = setTimeout(() => void search.run(), 250);
});
</script>

<template>
  <template v-if="trimmed">
    <div class="flex flex-col gap-3">
      <p class="flex items-center gap-2 text-sm font-mono text-fg-muted" aria-live="polite">
        <span class="tabular-nums">{{ resultCount }}</span>
        {{ resultCount === 1 ? "result" : "results" }} for
        <span class="text-fg truncate">"{{ trimmed }}"</span>
        <span
          v-if="search.loading.value"
          class="i-lucide:loader-circle size-3.5 shrink-0 text-fg-subtle animate-spin"
          aria-hidden="true"
        />
      </p>

      <FilterBar>
        <FilterChoice v-model="typeFilter" :options="typeOptions" label="type" />
        <FilterChoice
          v-if="!peopleOnly"
          v-model="sortKey"
          :options="sortOptions"
          label="sort by"
          icon="i-lucide:arrow-up-down"
        />
        <LayoutToggle v-if="!peopleOnly" v-model="layout" class="max-sm:ml-auto" />
      </FilterBar>
    </div>

    <ErrorText :message="search.error.value ?? ''" />

    <template v-if="!hasResults">
      <EmptyState v-if="search.loading.value" icon="i-lucide:search" title="searching" />
      <EmptyState v-else icon="i-lucide:search-x" :title="`nothing matches “${trimmed}”`">
        check the spelling, or try the original title.
      </EmptyState>
    </template>

    <SearchPeople
      v-if="people.length"
      :people="people"
      :total="peopleTotal"
      @show-all="typeFilter = 'person'"
    />

    <SearchTitles
      v-if="items.length"
      :items="items"
      :layout="layout"
      :heading="people.length > 0"
    />
  </template>

  <EmptyState v-else icon="i-lucide:clapperboard" title="start typing to search the catalog">
    {{
      search.remoteEnabled.value
        ? "movies, shows and people."
        : "searching the titles already here only."
    }}
  </EmptyState>
</template>
