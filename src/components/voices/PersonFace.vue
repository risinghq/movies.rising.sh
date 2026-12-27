<script setup lang="ts">
import type { Speaker } from "@/domain/voices/people";

/** A round face, or an initial for someone TMDB has no photo of. The caller gives the name. */
defineProps<{ person: Speaker; size: number }>();
</script>

<template>
  <img
    v-if="person.face"
    class="face"
    :src="person.face"
    alt=""
    :width="size"
    :height="size"
    loading="lazy"
    :style="{ '--size': `${size}px` }"
  />
  <span v-else class="face initial" aria-hidden="true" :style="{ '--size': `${size}px` }">
    {{ person.name.charAt(0) }}
  </span>
</template>

<style scoped>
.face {
  flex: none;
  inline-size: var(--size);
  block-size: var(--size);
  border-radius: 50%;
  object-fit: cover;
  object-position: top;
}

.initial {
  display: grid;
  place-items: center;
  background: var(--bg-elevated);
  color: var(--fg-muted);
  font-family: var(--font-mono, monospace);
  font-size: calc(var(--size) * 0.4);
  line-height: 1;
}
</style>
