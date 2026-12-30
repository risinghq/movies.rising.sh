<script setup lang="ts">
import type { Speaker } from "@/domain/voices/people";

/** A face whose edge gets wider as its voice gets louder. The caller gives the name. */
defineProps<{
  speaker: Speaker | null;
  /** Whether this face matters now. The others are dimmed. */
  isLit: boolean;
  /** From 0 to 1, or null while this person is not heard. */
  loudness: number | null;
}>();
</script>

<template>
  <component
    :is="speaker ? 'a' : 'span'"
    :href="speaker?.href"
    :title="speaker?.name"
    tabindex="-1"
    aria-hidden="true"
    class="face"
    :class="{ lit: isLit, speaking: loudness !== null }"
    :style="{ '--loudness': loudness ?? 0 }"
  >
    <img v-if="speaker?.face" :src="speaker.face" alt="" width="72" height="72" />
    <span v-else class="unknown"><span class="i-lucide:user-round size-1/2" /></span>
  </component>
</template>

<style scoped>
.face {
  position: relative;
  isolation: isolate;
  display: block;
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

.speaking::before {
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

.lit img,
.lit .unknown {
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

  .speaking::before {
    opacity: calc(0.45 + 0.55 * var(--loudness));
  }
}
</style>
