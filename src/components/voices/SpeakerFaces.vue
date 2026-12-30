<script setup lang="ts">
import { computed } from "vue";
import type { SpokenLine } from "@/domain/voices/quotes";
import SpeakerFace from "./SpeakerFace.vue";
import SpeakerName from "./SpeakerName.vue";

const props = defineProps<{
  lines: readonly SpokenLine[];
  /** The line being said, or null while the clip is not playing. */
  spokenLine: SpokenLine | null;
  /** From 0 to 1. */
  loudness: number;
}>();

const nameOf = (line: SpokenLine) => line.speaker?.name ?? "";

const faces = computed(() => {
  const litName = nameOf(props.spokenLine ?? props.lines[0]);
  const speakers = new Map(props.lines.map((line) => [nameOf(line), line.speaker]));
  return [...speakers].map(([name, speaker]) => ({ name, speaker, isLit: name === litName }));
});
const litFace = computed(() => faces.value.find((face) => face.isLit));
</script>

<template>
  <div class="speakers">
    <div class="faces">
      <SpeakerFace
        v-for="face in faces"
        :key="face.name"
        :speaker="face.speaker"
        :is-lit="face.isLit"
        :loudness="face.isLit && spokenLine ? loudness : null"
      />
    </div>

    <div class="names">
      <SpeakerName v-if="litFace" :key="litFace.name" :speaker="litFace.speaker" />
    </div>
  </div>
</template>

<style scoped>
.speakers {
  display: flex;
  flex-direction: var(--speakers-direction, row);
  align-items: var(--speakers-align, center);
  gap: 0.75rem;
}

.faces {
  display: flex;
  flex: none;
  gap: 0.625rem;
  /* Room for the ring at its widest, above and below. */
  padding-block: 0.375rem;
}

.names {
  display: flex;
  flex-direction: column;
  align-items: start;
  min-inline-size: 0;
  font-family: var(--font-mono, monospace);
  line-height: 1.4;
}
</style>
