<script setup lang="ts">
import type { VoiceTile as Tile } from "@/read-models/voice-tiles";
import VoiceTile from "./VoiceTile.vue";

defineProps<{ voices: readonly Tile[] }>();
</script>

<template>
  <ul class="tiles">
    <li v-for="voice in voices" :key="voice.slug">
      <VoiceTile :voice="voice" />
    </li>
  </ul>
</template>

<style scoped>
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 1rem;
}
</style>
