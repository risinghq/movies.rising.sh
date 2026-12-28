<script setup lang="ts">
import Poster from "@/components/media/Poster.vue";

/** `share` is the part of the largest one, from 0 to 1. */
type RankedBar = {
  key: string;
  label: string;
  value: string;
  share: number;
  film?: { slug: string; posterPath: string | null };
};

defineProps<{ bars: readonly RankedBar[] }>();
</script>

<template>
  <ol class="ranked-bars">
    <li v-for="{ key, label, value, share, film } in bars" :key="key">
      <component
        :is="film ? 'a' : 'div'"
        :href="film ? `/media/${film.slug}` : undefined"
        class="entry"
        :class="{ film, 'focus-ring': film }"
      >
        <Poster v-if="film" :path="film.posterPath" :title="label" size="w185" />
        <span class="words">
          <span class="label">{{ label }}</span>
          <span class="value">{{ value }}</span>
          <span class="bar" :style="{ '--share': share }" />
        </span>
      </component>
    </li>
  </ol>
</template>

<style scoped>
.ranked-bars {
  display: grid;
  gap: 1rem;
  font-family: var(--font-mono, monospace);
}

.entry {
  display: grid;
  align-items: center;
  border-radius: 0.5rem;
}

.film {
  grid-template-columns: 3.5rem minmax(0, 1fr);
  gap: 1rem;
}

.words {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 0.5rem 1rem;
}

.label {
  font-size: 0.875rem;
  overflow-wrap: anywhere;
  transition: color 150ms ease-out;
}

.film .label {
  font-size: 1rem;
}

.value {
  color: var(--fg-muted);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.bar {
  grid-column: 1 / -1;
  inline-size: max(0.25rem, calc(var(--share) * 100%));
  block-size: 0.5rem;
  border-radius: 0.25rem;
  background: var(--accent-fill);
}

@media (hover: hover) and (pointer: fine) {
  .film:hover .label {
    color: var(--accent);
  }
}
</style>
