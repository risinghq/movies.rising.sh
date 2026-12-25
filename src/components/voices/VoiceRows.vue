<script setup lang="ts">
import type { VoiceRow as Row } from "@/read-models/voice-rows";
import VoiceRow from "./VoiceRow.vue";

defineProps<{ voices: readonly Row[] }>();
</script>

<template>
  <ul class="flex flex-col divide-y divide-border border-y border-border">
    <li v-for="voice in voices" :key="voice.slug">
      <VoiceRow :voice="voice" />
    </li>
  </ul>
</template>
