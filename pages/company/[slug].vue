<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./[slug].server";
import CompanyFilterNav from "@/components/company/CompanyFilterNav.vue";
import CompanyHeader from "@/components/company/CompanyHeader.vue";
import StudioNotes from "@/components/company/StudioNotes.vue";
import CompanyTitles from "@/islands/CompanyTitles.vue";
import { Island } from "@/pages-runtime/Island";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import { companyLabel, companySlug, type CompanyFilter } from "@/shared/company";

const props = defineProps<Props>();

const slug = companySlug(props.company.kind, props.company.tmdbId);
// TMDB lists no movies for a network, so a network page shows no filter.
const filterable = props.company.kind !== "network";
const emptyNoun = computed(() => ({ all: "titles", movie: "movies", show: "shows" })[props.filter]);

function filterHref(filter: CompanyFilter) {
  return filter === "all" ? `/company/${slug}` : `/company/${slug}?type=${filter}`;
}
</script>

<template>
  <main class="flex-1 font-mono">
    <CompanyHeader :company="company" />

    <div v-if="studio" class="container w-full pt-6 pb-4">
      <StudioNotes :studio="studio" />
    </div>

    <div class="container w-full flex flex-col gap-4 pt-4 pb-10 sm:(gap-5 pt-5 pb-16)">
      <div class="flex flex-col gap-2 sm:(flex-row items-center justify-between)">
        <CompanyFilterNav v-if="filterable" :filter="filter" :href="filterHref" />
        <span class="text-xs text-fg-subtle">sorted by popularity</span>
      </div>

      <EmptyState v-if="failed" icon="i-lucide:cloud-alert" title="couldn't reach TMDB">
        <template #actions>
          <ButtonLink :href="filterHref(filter)">try again</ButtonLink>
        </template>
      </EmptyState>

      <EmptyState v-else-if="titles.length === 0" icon="i-lucide:film" title="no titles">
        TMDB has no {{ emptyNoun }} for this {{ companyLabel(company.kind) }}.
        <template v-if="filter !== 'all'" #actions>
          <ButtonLink :href="filterHref('all')">show all</ButtonLink>
        </template>
      </EmptyState>

      <Island
        v-else
        :of="CompanyTitles"
        :slug="slug"
        :filter="filter"
        :initial="titles"
        :initial-has-more="hasMore"
      />
    </div>
  </main>
</template>
