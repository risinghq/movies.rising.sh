<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./[craft].server";
import CraftOpening from "@/components/crafts/CraftOpening.vue";
import CraftPeople from "@/components/crafts/CraftPeople.vue";
import PageSection from "@/components/ui/PageSection.vue";
import GuestFaces from "@/components/voices/GuestFaces.vue";
import { CRAFTS, CRAFTS_PATH, craftPath } from "@/shared/crafts";

const props = defineProps<Props>();

const next = computed(() => {
  const index = CRAFTS.findIndex((craft) => craft.slug === props.craft.slug);
  return CRAFTS[(index + 1) % CRAFTS.length];
});
</script>

<template>
  <main class="flex-1">
    <CraftOpening :craft="craft" />

    <div class="container flex flex-col gap-16 py-10 sm:py-14">
      <PageSection v-if="guests.length" title="they came to talk about it">
        <GuestFaces :guests="guests" />
      </PageSection>

      <PageSection
        v-if="people.length"
        title="names to know"
        hint="in order of their work on the films most people have rated."
      >
        <CraftPeople :people="people" />
      </PageSection>

      <nav class="flex flex-wrap justify-between gap-x-6 font-mono text-sm" aria-label="crafts">
        <a :href="CRAFTS_PATH" class="quiet-link py-3">all crafts</a>
        <a :href="craftPath(next.slug)" class="quiet-link py-3">next: {{ next.name }}</a>
      </nav>
    </div>
  </main>
</template>
