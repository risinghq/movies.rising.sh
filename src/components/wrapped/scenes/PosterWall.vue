<script setup lang="ts">
import { computed } from "vue";
import { wallPicture } from "../story-pictures";

/** Every poster of the year, dim, behind what the slide tells. A short year repeats itself. */
const props = defineProps<{ posters: string[] }>();

const COLUMNS = 5;
const ROWS = 6;

const columns = computed(() => {
  const { posters } = props;
  if (!posters.length) return [];

  const pictureAt = (tile: number) => wallPicture(posters[tile % posters.length]!);
  return Array.from({ length: COLUMNS }, (_, column) =>
    Array.from({ length: ROWS }, (_, row) => pictureAt(row * COLUMNS + column)),
  );
});
</script>

<template>
  <div class="poster-wall" aria-hidden="true">
    <div class="tiles">
      <div v-for="(column, position) in columns" :key="position" class="column">
        <img v-for="(src, tile) in column" :key="tile" :src="src" alt="" class="tile" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.poster-wall {
  position: absolute;
  z-index: -1;
  display: grid;
  overflow: hidden;
  inset: 0;
  place-items: center;
}

.poster-wall::after {
  position: absolute;
  background: oklch(from var(--surface) l c h / 0.8);
  content: "";
  inset: 0;
}

.tiles {
  display: grid;
  inline-size: max(130vw, 90vh);
  gap: 0.5rem;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  rotate: -8deg;
}

.column {
  display: grid;
  gap: 0.5rem;
}

.tile {
  inline-size: 100%;
  aspect-ratio: 2 / 3;
  border-radius: 0.375rem;
  object-fit: cover;
}

@media (prefers-reduced-motion: no-preference) {
  .tiles {
    animation: drift 7s var(--ease-out) backwards;
  }

  /* Neighbours pass each other. */
  .column {
    animation: pass 14s ease-in-out infinite alternate;
  }

  .column:nth-child(even) {
    animation-direction: alternate-reverse;
  }
}

@keyframes pass {
  from {
    transform: translateY(-7%);
  }

  to {
    transform: translateY(7%);
  }
}

@keyframes drift {
  from {
    transform: translateY(18%);
  }
}
</style>
