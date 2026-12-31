<script setup lang="ts">
import type { Props } from "./index.server";
import CraftTiles from "@/components/crafts/CraftTiles.vue";
import PageSection from "@/components/ui/PageSection.vue";
import PageTitle from "@/components/ui/PageTitle.vue";

defineProps<Props>();
</script>

<template>
  <main class="page-shell">
    <div class="flex flex-col gap-2">
      <PageTitle>the people behind the picture</PageTitle>
      <p class="max-w-[36rem] text-pretty font-mono text-sm text-fg-muted">
        each craft, with a film that shows it and who did it there.
      </p>
    </div>
    <PageSection v-for="group in groups" :key="group.title" :title="group.title" :hint="group.hint">
      <CraftTiles :crafts="group.crafts" />
    </PageSection>
  </main>
</template>
