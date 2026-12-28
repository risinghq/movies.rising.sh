<script setup lang="ts">
import type { PageView } from "./page-view";
import PageBoundary from "./PageBoundary.vue";

/** The page inside its layouts, from `depth` in. Draws itself once for each layout. */
const { view, depth } = defineProps<{ view: PageView; depth: number }>();
</script>

<template>
  <PageBoundary
    v-if="view.boundaryAt(depth)"
    :boundary="view.boundaryAt(depth)!"
    :generation="view.generation"
    @fail="view.onFailure"
  >
    <component :is="view.layouts[depth]" v-if="depth < view.layouts.length">
      <PageTree :view="view" :depth="depth + 1" />
    </component>
    <component :is="view.page" v-else :key="view.pageKey" v-bind="view.props" />
  </PageBoundary>
  <component :is="view.layouts[depth]" v-else-if="depth < view.layouts.length">
    <PageTree :view="view" :depth="depth + 1" />
  </component>
  <component :is="view.page" v-else :key="view.pageKey" v-bind="view.props" />
</template>
