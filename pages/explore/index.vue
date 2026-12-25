<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./index.server";
import PageTitle from "@/components/ui/PageTitle.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import OpinionList from "@/components/voices/OpinionList.vue";
import VoiceRows from "@/components/voices/VoiceRows.vue";

const props = defineProps<Props>();

const sections = computed(() =>
  [
    { name: "shows", voices: props.voices.filter((voice) => voice.kind === "show") },
    { name: "people", voices: props.voices.filter((voice) => voice.kind === "person") },
  ].filter((section) => section.voices.length > 0),
);
</script>

<template>
  <main class="container flex flex-1 flex-col gap-10 pt-4 pb-10 sm:pt-8 sm:pb-16">
    <header class="flex flex-col gap-1.5 sm:gap-2">
      <PageTitle>explore</PageTitle>
      <p class="font-mono text-xs text-fg-muted sm:text-[0.8125rem]">
        find your next film through the shows and people who talk about them.
      </p>
    </header>

    <section v-if="opinions.length" class="flex flex-col gap-4">
      <SectionTitle>what they say</SectionTitle>
      <OpinionList :opinions="opinions" />
    </section>

    <section v-for="section in sections" :key="section.name" class="flex flex-col gap-4">
      <SectionTitle>{{ section.name }}</SectionTitle>
      <VoiceRows :voices="section.voices" />
    </section>
  </main>
</template>
