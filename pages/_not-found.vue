<script setup lang="ts">
import { Link } from "@void/vue";
import EmptyState from "@/components/ui/EmptyState.vue";

// Void passes an `error` prop this page does not show; keep it off the markup.
defineOptions({ inheritAttrs: false });
</script>

<template>
  <main class="page-shell">
    <h1 class="sr-only">nothing at this address</h1>
    <EmptyState icon="i-lucide:film" title="nothing at this address">
      the link may be wrong or out of date. search for the title or person instead.
      <template #actions>
        <Link href="/search" class="btn">search</Link>
      </template>
    </EmptyState>
  </main>
</template>
