<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./index.server";
import PageHeader from "@/components/ui/PageHeader.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import OpinionList from "@/islands/OpinionList.vue";
import { Island } from "@/pages-runtime/Island";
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
  <main class="page-shell">
    <PageHeader title="explore">
      find your next film through the shows and people who talk about them.
    </PageHeader>

    <section v-if="opinions.length" class="flex flex-col gap-4">
      <SectionTitle>what they say</SectionTitle>
      <Island :of="OpinionList" :opinions="opinions" />
    </section>

    <section v-for="section in sections" :key="section.name" class="flex flex-col gap-4">
      <SectionTitle>{{ section.name }}</SectionTitle>
      <VoiceRows :voices="section.voices" />
    </section>
  </main>
</template>
