<script setup lang="ts">
import type { Props } from "./search.server";
import SearchResults from "@/islands/SearchResults.vue";
import { Island } from "@/pages-runtime/Island";

defineProps<Props>();
</script>

<template>
  <main class="page-shell gap-6">
    <h1 class="sr-only">search</h1>
    <Island
      :of="SearchResults"
      wake="load"
      :query="query"
      :type="type"
      :sort="sort"
      :layout="layout"
      :results="results"
    />
  </main>
</template>
