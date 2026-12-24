<script setup lang="ts">
import type { Speaker } from "@/domain/voices/quotes";

defineProps<{
  speaker: Speaker;
  /** How much of their clip has played, from 0 to 1. Draws a ring around the face. */
  progress: number;
}>();
</script>

<template>
  <span class="face">
    <img
      :src="speaker.face"
      alt=""
      width="56"
      height="56"
      loading="lazy"
      decoding="async"
      class="size-full rounded-full object-cover"
    />
    <svg v-if="progress > 0" viewBox="0 0 64 64" class="played" aria-hidden="true">
      <circle cx="32" cy="32" r="30.5" pathLength="1" :stroke-dashoffset="1 - progress" />
    </svg>
  </span>
</template>

<style scoped>
.face {
  position: relative;
  display: block;
  flex: none;
  inline-size: 3.5rem;
  block-size: 3.5rem;
}

.played {
  position: absolute;
  inset: -4px;
  rotate: -90deg;
}

circle {
  fill: none;
  stroke: var(--accent);
  stroke-width: 2.5;
  stroke-dasharray: 1;
  /* The browser reports the time about four times a second. */
  transition: stroke-dashoffset 250ms linear;
}
</style>
