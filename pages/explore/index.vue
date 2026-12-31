<script setup lang="ts">
import type { Props } from "./index.server";
import CraftTiles from "@/components/crafts/CraftTiles.vue";
import PageSection from "@/components/ui/PageSection.vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import PickTiles from "@/components/voices/PickTiles.vue";
import ShowTiles from "@/components/voices/ShowTiles.vue";
import { CRAFTS_PATH } from "@/shared/crafts";
import { PICKS_PATH } from "@/shared/voices";

defineProps<Props>();
</script>

<template>
  <main class="page-shell">
    <div class="flex flex-col gap-2">
      <PageTitle>explore</PageTitle>
      <p class="max-w-[36rem] text-pretty font-mono text-sm text-fg-muted">
        find your next film through the people who talk about films and who make them.
      </p>
    </div>

    <PageSection v-if="shows.length" title="shows to follow">
      <ShowTiles :shows="shows" />
    </PageSection>

    <PageSection v-if="picks.length" title="their favorite films">
      <template #aside>
        <a :href="PICKS_PATH" class="accent-link">all lists</a>
      </template>
      <PickTiles :picks="picks" />
    </PageSection>

    <PageSection title="the people behind the picture">
      <template #aside>
        <a :href="CRAFTS_PATH" class="accent-link">all crafts</a>
      </template>
      <CraftTiles :crafts="crafts" />
    </PageSection>
  </main>
</template>
