<script setup lang="ts">
import type { Opinion } from "@/read-models/opinions";
import FilmStill from "@/components/media/FilmStill.vue";

defineProps<{ films: readonly Opinion["film"][]; current: number }>();
const emit = defineEmits<{ choose: [position: number] }>();
</script>

<template>
  <ul class="films" aria-label="films they talk about">
    <li v-for="(film, position) in films" :key="position">
      <button
        type="button"
        class="film"
        :aria-pressed="position === current"
        @click="emit('choose', position)"
      >
        <span class="frame">
          <FilmStill :film="film" sizes="(width < 48rem) 42vw, 11rem" />
        </span>
        <span class="name">{{ film.title }}</span>
      </button>
    </li>
  </ul>
</template>

<style scoped>
/* On a phone the films scroll sideways, and the cut one shows that there are more. */
.films {
  display: grid;
  grid-auto-columns: minmax(8.5rem, 1fr);
  grid-auto-flow: column;
  gap: 0.75rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.film {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  inline-size: 100%;
  border-radius: 0.375rem;
  color: var(--fg-muted);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
  text-align: start;
  transition: color 150ms ease-out;
}

.film:focus-visible {
  outline-offset: -2px !important;
}

.frame {
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border-radius: 0.375rem;
  background: var(--bg-elevated);
  opacity: 0.6;
  transition: opacity 150ms ease-out;
}

.name {
  overflow: hidden;
  border-block-start: 2px solid transparent;
  padding-block-start: 0.375rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.film[aria-pressed="true"] {
  color: var(--fg);
}

.film[aria-pressed="true"] .frame {
  opacity: 1;
}

.film[aria-pressed="true"] .name {
  border-color: var(--accent);
}

@media (hover: hover) and (pointer: fine) {
  .film:hover {
    color: var(--fg);
  }

  .film:hover .frame {
    opacity: 1;
  }
}
</style>
