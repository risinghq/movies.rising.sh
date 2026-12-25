<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./index.server";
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
  <main class="container w-full flex-1 flex flex-col gap-10 py-8 font-mono sm:py-12">
    <div class="flex flex-col gap-2">
      <h1 class="text-lg text-fg">explore</h1>
      <p class="text-sm text-fg-muted">
        find your next film through the shows and people who talk about them.
      </p>
    </div>

    <section v-if="opinions.length" class="flex flex-col gap-6">
      <h2 class="text-sm text-fg-muted">what they say</h2>
      <OpinionList :opinions="opinions" />
    </section>

    <section v-for="section in sections" :key="section.name" class="flex flex-col gap-4">
      <h2 class="text-sm text-fg-muted">{{ section.name }}</h2>
      <VoiceRows :voices="section.voices" />
    </section>
  </main>
</template>
