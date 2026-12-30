<script setup lang="ts">
import { computed } from "vue";
import FilmStill from "@/components/media/FilmStill.vue";
import type { CraftTile } from "@/read-models/crafts";
import { craftPath } from "@/shared/crafts";
import { creditLine } from "@/shared/credit-line";

/** A craft, shown by a film and the people who did it there. */
const props = defineProps<{ craft: CraftTile }>();

const credit = computed(() => creditLine(props.craft.people));
</script>

<template>
  <a :href="craftPath(craft.slug)" class="tile focus-ring" data-ground="dark">
    <FilmStill
      v-if="craft.film"
      :film="craft.film"
      sizes="(width >= 64rem) 17rem, (width >= 40rem) 50vw, 100vw"
      class="still"
    />
    <span class="words">
      <span class="name">{{ craft.name }}</span>
      <span v-if="craft.film && credit" class="credit">
        {{ credit }}
        <span class="film">{{ craft.film.title }}</span>
      </span>
    </span>
  </a>
</template>

<style scoped>
.tile {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 0.75rem;
  background: var(--bg-elevated);
  color: var(--fg);
}

.tile > * {
  grid-area: 1 / 1;
  min-block-size: 0;
}

/* The still fades out itself: a shade over it leaves a bright line at the rounded corners. */
.still {
  mask-image: linear-gradient(to top, transparent, rgb(0 0 0 / 0.15) 35%, black 85%);
}

.words {
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 0.25rem;
  padding: 1rem;
  overflow-wrap: anywhere;
}

.name {
  font-size: 1.125rem;
  font-weight: 500;
  line-height: 1.25;
  transition: color 150ms ease-out;
}

.credit {
  color: var(--fg-muted);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
  line-height: 1.4;
}

.film {
  display: block;
  overflow: hidden;
  color: var(--fg-subtle);
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .tile:hover .name {
    color: var(--accent);
  }
}

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .still {
    transition: transform 0.4s ease-out;
  }

  .tile:hover .still {
    transform: scale(1.03);
  }
}

@media (width >= 64rem) {
  .tile {
    aspect-ratio: 4 / 3;
  }
}
</style>
