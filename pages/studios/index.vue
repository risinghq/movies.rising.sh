<script setup lang="ts">
import type { Props } from "./index.server";
import StudioTiles from "@/components/company/StudioTiles.vue";
import PageSection from "@/components/ui/PageSection.vue";
import PageTitle from "@/components/ui/PageTitle.vue";

defineProps<Props>();
</script>

<template>
  <main class="page-shell">
    <div class="flex flex-col gap-2">
      <PageTitle>studios with a hand of their own</PageTitle>
      <p class="max-w-[36rem] text-pretty font-mono text-sm text-fg-muted">
        the ones whose work you can recognize, and what we think of them. the biggest names are
        missing on purpose: they release every kind of film, so no look is theirs.
      </p>
    </div>
    <PageSection v-for="group in groups" :key="group.title" :title="group.title" :hint="group.hint">
      <StudioTiles :studios="group.studios" />
    </PageSection>
  </main>
</template>
