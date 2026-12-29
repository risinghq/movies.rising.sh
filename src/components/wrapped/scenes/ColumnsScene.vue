<script setup lang="ts">
import { computed } from "vue";
import type { StoryColumn } from "../story";
import { columnPicture, UPRIGHT } from "../story-pictures";

/** A bar chart whose bars are the films. The bars lie down on an upright screen. */
const props = defineProps<{ columns: StoryColumn[] }>();

const bars = computed(() =>
  props.columns.map((column) => ({ ...column, picture: columnPicture(column.film) })),
);
</script>

<template>
  <ol class="columns-scene">
    <li
      v-for="({ film, value, share, picture }, index) in bars"
      :key="film.slug"
      class="column"
      :style="{ '--share': share, '--i': index }"
    >
      <span class="bar">
        <picture v-if="picture">
          <source :media="UPRIGHT" :srcset="picture.upright" />
          <img :src="picture.wide" alt="" class="picture" />
        </picture>
      </span>
      <span class="title">{{ film.title }}</span>
      <span class="value">{{ value }}</span>
    </li>
  </ol>
</template>

<style scoped>
.columns-scene {
  display: grid;
  container-type: size;
  grid-auto-rows: minmax(0, 1fr);
  gap: 0.75rem;
}

.column {
  display: grid;
  grid-template: minmax(0, 1fr) auto / minmax(0, 1fr) auto;
  gap: 0.25rem 1rem;
  font-size: 0.875rem;
}

.bar {
  grid-column: 1 / -1;
  inline-size: max(3rem, calc(var(--share) * 100%));
  overflow: hidden;
  border-radius: 0.5rem;
  background: var(--border);
}

.picture {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  object-position: 50% 25%;
}

.title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.value {
  font-weight: 700;
}

@media (orientation: landscape) {
  .columns-scene {
    grid-auto-columns: minmax(0, 15rem);
    grid-auto-flow: column;
    grid-auto-rows: auto;
    grid-template-rows: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .column {
    grid-template: auto auto auto / minmax(0, 1fr);
    align-content: end;
    gap: 0.5rem;
  }

  .bar {
    grid-column: auto;
    inline-size: auto;
    block-size: max(3rem, calc(var(--share) * (100cqb - 5rem)));
  }

  .title {
    order: 1;
  }

  .value {
    order: -1;
    font-size: 1.5rem;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .bar {
    animation: grow-right 0.6s var(--ease-out) calc(var(--reveal) + var(--i) * 90ms) backwards;
  }

  @media (orientation: landscape) {
    .bar {
      animation-name: grow-up;
    }
  }
}

@keyframes grow-right {
  from {
    clip-path: inset(0 100% 0 0);
  }
}

@keyframes grow-up {
  from {
    clip-path: inset(100% 0 0);
  }
}
</style>
