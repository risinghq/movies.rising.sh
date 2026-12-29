<script setup lang="ts">
import type { StoryRow } from "../story";
import YearInFilms from "../YearInFilms.vue";

/** The whole year on one card. */
defineProps<{ year: number; posters: string[]; rows: StoryRow[] }>();
</script>

<template>
  <div class="recap-scene">
    <YearInFilms class="year" :year="year" :posters="posters" />
    <dl class="rows">
      <div
        v-for="({ label, value }, index) in rows"
        :key="label"
        class="row"
        :style="{ '--i': index }"
      >
        <dt class="label">{{ label }}</dt>
        <dd class="value">{{ value }}</dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
.recap-scene {
  display: grid;
  container-type: size;
  gap: 1.5rem;
  grid-template-rows: auto minmax(0, 1fr);
}

/* Four digits of 0.6em. */
.year {
  font-size: min(calc(100cqi / 2.4), 27cqb);
}

/* The rows share the height that is left, up to a height that still reads as a table. */
.rows {
  display: grid;
  align-content: start;
  grid-auto-rows: minmax(1.625rem, 4.5rem);
}

.row {
  display: grid;
  align-content: center;
  align-items: baseline;
  border-block-start: 1px solid var(--border);
  gap: 1rem;
  grid-template-columns: 9ch minmax(0, 1fr);
}

.label {
  color: var(--fg-muted);
  font-size: 0.875rem;
}

.value {
  overflow: hidden;
  font-size: clamp(1rem, 4cqi, 1.25rem);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (orientation: landscape) {
  .recap-scene {
    align-items: center;
    gap: 4rem;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr);
  }

  .rows {
    block-size: 100%;
    align-content: center;
  }

  .year {
    font-size: min(calc(100cqi / 5.2), 60cqb);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .year {
    animation: settle 0.7s var(--ease-out) backwards;
  }

  .row {
    animation: rise 0.4s var(--ease-out) calc(var(--detail) + var(--i) * 90ms) backwards;
  }
}

@keyframes settle {
  from {
    opacity: 0;
    transform: scale(0.94);
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(0.75rem);
  }
}
</style>
