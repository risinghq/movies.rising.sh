<script setup lang="ts">
import { computed } from "vue";
import { posterPicture } from "../story-pictures";

/** The films of the year, side by side. */
const props = defineProps<{ posters: string[] }>();

const MOST = 6;

const shown = computed(() => props.posters.slice(0, MOST).map(posterPicture));
</script>

<template>
  <div class="finale-scene" :style="{ '--count': shown.length }" aria-hidden="true">
    <img
      v-for="(src, index) in shown"
      :key="src"
      :src="src"
      alt=""
      class="poster"
      :style="{ '--i': index }"
    />
  </div>
</template>

<style scoped>
.finale-scene {
  --columns: min(var(--count), 3);
  --rows: round(up, calc(var(--count) / 3), 1);
  --gap: 0.75rem;

  display: flex;
  container-type: size;
  flex-wrap: wrap;
  align-content: end;
  gap: var(--gap);
}

/* As wide as its column, unless that makes the rows too tall for the screen. */
.poster {
  inline-size: min(
    calc((100cqi - (var(--columns) - 1) * var(--gap)) / var(--columns) - 0.1px),
    calc((100cqb - (var(--rows) - 1) * var(--gap)) / var(--rows) * 2 / 3)
  );
  aspect-ratio: 2 / 3;
  border-radius: 0.5rem;
  object-fit: cover;
}

@media (orientation: landscape) {
  .finale-scene {
    --columns: var(--count);
    --rows: 1;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .poster {
    animation: rise 0.5s var(--ease-out) calc(var(--i) * 45ms) backwards;
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(2rem);
  }
}
</style>
