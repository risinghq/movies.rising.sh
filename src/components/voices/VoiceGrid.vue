<script setup lang="ts">
import type { Voice } from "@/domain/voices/voices";
import VoiceCard from "./VoiceCard.vue";

defineProps<{ voices: readonly Voice[] }>();
</script>

<template>
  <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    <li v-for="voice in voices" :key="voice.slug">
      <VoiceCard :voice="voice" />
    </li>
  </ul>
</template>
