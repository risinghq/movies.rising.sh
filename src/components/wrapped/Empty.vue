<script setup lang="ts">
import { Link } from "@void/vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import PageTitle from "@/components/ui/PageTitle.vue";

defineProps<{ year: number }>();
</script>

<template>
  <section class="flex flex-col gap-4">
    <PageTitle>{{ year }} wrapped</PageTitle>
    <EmptyState icon="i-lucide:film" title="your recap starts with one watch">
      log a film or an episode, and this page adds up the people, genres and hours of your year.
      <template #actions>
        <Link href="/" class="btn">go to your library</Link>
      </template>
    </EmptyState>
  </section>
</template>
