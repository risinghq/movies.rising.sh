<script setup lang="ts">
import { computed } from "vue";
import { tmdbImage } from "@/shared/tmdb-image";

/** A year whose digits are cut from its posters. With fewer posters than digits, they repeat. */
const props = defineProps<{ year: number; posters: readonly string[] }>();

const digits = computed(() =>
  [...String(props.year)].map((digit, index) => {
    const poster = props.posters[index % props.posters.length];
    return { digit, style: poster ? { "--poster": `url("${tmdbImage(poster, "w342")}")` } : {} };
  }),
);
</script>

<template>
  <span class="digits" :class="{ filled: posters.length }">
    <span class="sr-only">{{ year }}</span>
    <span
      v-for="({ digit, style }, index) in digits"
      :key="index"
      :style="style"
      class="digit"
      aria-hidden="true"
    >
      {{ digit }}
    </span>
  </span>
</template>

<style scoped>
.digits {
  display: inline-flex;
  font-family: var(--font-mono, monospace);
  font-weight: 900;
  line-height: 0.8;
}

/* The veil lifts a dark poster in the dark theme and lowers a light one in the light theme, so
   no digit is lost in the page. */
.filled .digit {
  --veil: light-dark(oklch(0 0 0 / 0.25), oklch(1 0 0 / 0.22));

  padding-block: 0.06em;
  background:
    linear-gradient(var(--veil), var(--veil)),
    var(--poster) center / cover,
    var(--fg-subtle);
  background-clip: text;
  color: transparent;
}
</style>
