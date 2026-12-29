<script setup lang="ts">
import { computed } from "vue";
import { wallPicture } from "../story-pictures";

/** Every poster of the year, dim, behind what the slide tells. A short year repeats itself. */
const props = defineProps<{ posters: string[] }>();

const TILES = 30;

const tiles = computed(() =>
  Array.from({ length: props.posters.length ? TILES : 0 }, (_, tile) =>
    wallPicture(props.posters[tile % props.posters.length]!),
  ),
);
</script>

<template>
  <div class="poster-wall" aria-hidden="true">
    <div class="tiles">
      <img v-for="(src, tile) in tiles" :key="tile" :src="src" alt="" class="tile" />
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
  background: oklch(from var(--surface) l c h / 0.82);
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
}

@keyframes drift {
  from {
    transform: translateY(18%);
  }
}
</style>
