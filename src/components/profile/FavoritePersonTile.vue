<script setup lang="ts">
import { tmdbImage } from "@/shared/tmdb-image";
import { initials } from "./initials";

// The caption names the link, so the portrait is decorative.
defineProps<{ name: string; slug: string; profilePath: string | null }>();
</script>

<template>
  <a :href="`/person/${slug}`" class="person focus-ring">
    <img
      v-if="profilePath"
      :src="tmdbImage(profilePath, 'w185')"
      alt=""
      loading="lazy"
      decoding="async"
      class="portrait"
    />
    <span v-else class="portrait initials" aria-hidden="true">{{ initials(name) }}</span>
    <span class="name">{{ name }}</span>
  </a>
</template>

<style scoped>
.person {
  display: flex;
  flex-direction: column;
  border-radius: 0.5rem;
  font-family: var(--font-mono, monospace);
}

.portrait {
  inline-size: 100%;
  aspect-ratio: 4 / 5;
  border-radius: 0.5rem;
  background: var(--bg-elevated);
  object-fit: cover;
  object-position: top;
}

.initials {
  display: grid;
  place-items: center;
  color: var(--fg-muted);
  font-size: 1.25rem;
}

.name {
  margin-block-start: 0.5rem;
  font-size: 0.75rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
  transition: color 150ms ease-out;
}

@media (hover: hover) and (pointer: fine) {
  .person:hover .name {
    color: var(--accent);
  }
}
</style>
