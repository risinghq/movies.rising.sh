<script setup lang="ts">
import type { Props } from "./index.server";
import CuratedListCard from "@/components/lists/CuratedListCard.vue";

defineProps<Props>();
</script>

<template>
  <main class="container w-full flex-1 flex flex-col gap-6 py-8 font-mono sm:py-12">
    <div class="flex flex-col gap-2">
      <h1 class="text-lg text-fg">lists</h1>
      <p class="text-sm text-fg-muted">films people recommended, with a link to where they did.</p>
    </div>

    <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="list in lists" :key="list.slug">
        <CuratedListCard :list="list" :signed-in="signedIn" />
      </li>
    </ul>
  </main>
</template>
