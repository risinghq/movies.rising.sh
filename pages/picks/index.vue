<script setup lang="ts">
import type { Props } from "./index.server";
import PageTitle from "@/components/ui/PageTitle.vue";
import PickTiles from "@/components/voices/PickTiles.vue";

defineProps<Props>();
</script>

<template>
  <main class="page-shell">
    <div class="flex flex-col gap-2">
      <PageTitle>their favorite films</PageTitle>
      <p class="max-w-[36rem] text-pretty font-mono text-sm text-fg-muted">
        actors and directors choose a few films and say why.
      </p>
    </div>
    <PickTiles :picks="picks" />
  </main>
</template>
