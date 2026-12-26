<script setup lang="ts">
import EmptyState from "@/components/ui/EmptyState.vue";
import PageTitle from "@/components/ui/PageTitle.vue";

const props = defineProps<{ year: number; displayName: string }>();
</script>

<template>
  <section class="flex flex-col gap-4">
    <PageTitle>{{ props.displayName }}'s {{ props.year }} wrapped</PageTitle>
    <EmptyState icon="i-lucide:lock" title="it opens on December 1">
      by then the year is complete enough to share.
    </EmptyState>
  </section>
</template>
