<script setup lang="ts">
import { computed } from "vue";
import type { SpokenLine } from "@/domain/voices/quotes";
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
  const lit = props.spokenLine ? [props.spokenLine] : props.lines.filter((line) => line.main);
  const litNames = new Set(lit.map(nameOf));
  const speakers = new Map(props.lines.map((line) => [nameOf(line), line.speaker]));
  return [...speakers].map(([name, speaker]) => ({ name, speaker, isLit: litNames.has(name) }));
});
const litFaces = computed(() => faces.value.filter((face) => face.isLit));
</script>

<template>
  <div class="speakers">
    <!-- The names link to the same pages. -->
    <div class="faces" aria-hidden="true">
      <component
        :is="face.speaker ? 'a' : 'span'"
        v-for="face in faces"
        :key="face.name"
        :href="face.speaker?.href"
        :title="face.speaker?.name"
        tabindex="-1"
        class="face"
        :class="{ lit: face.isLit, speaking: face.isLit && spokenLine }"
        :style="{ '--loudness': face.isLit && spokenLine ? loudness : 0 }"
      >
        <img v-if="face.speaker?.face" :src="face.speaker.face" alt="" width="72" height="72" />
        <span v-else class="unknown"><span class="i-lucide:user-round size-1/2" /></span>
      </component>
    </div>

    <div class="names">
      <SpeakerName v-for="face in litFaces" :key="face.name" :speaker="face.speaker" />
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

.face {
  position: relative;
  isolation: isolate;
  flex: none;
  inline-size: var(--face-size, 3rem);
  block-size: var(--face-size, 3rem);
  border-radius: 50%;
}

/* A disc behind the face, so its visible edge gets wider as the voice gets louder. */
.face::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  border-radius: 50%;
  background: var(--accent);
  content: "";
  opacity: 0;
  transform: scale(calc(1.07 + 0.15 * var(--loudness) * var(--loudness)));
  transition:
    transform 120ms linear,
    opacity 150ms ease-out;
}

.face.speaking::before {
  opacity: 1;
}

.face img,
.unknown {
  inline-size: 100%;
  block-size: 100%;
  border-radius: 50%;
  object-fit: cover;
  opacity: 0.45;
  transition: opacity 150ms ease-out;
}

.face.lit img,
.face.lit .unknown {
  opacity: 1;
}

.unknown {
  display: grid;
  place-items: center;
  background: var(--bg-elevated);
  color: var(--fg-muted);
}

@media (prefers-reduced-motion: reduce) {
  .face::before {
    transform: scale(1.09);
  }

  .face.speaking::before {
    opacity: calc(0.45 + 0.55 * var(--loudness));
  }
}
</style>
