<script setup lang="ts">
import FilmStill from "./FilmStill.vue";

/** A still that fills the header behind the words. The header must be `isolation: isolate`, and
    `--overlap` keeps the still off the part of the header that hangs below it. */
defineProps<{ film: { posterPath: string | null; backdropPath: string | null } }>();
</script>

<template>
  <div class="film-screen" aria-hidden="true">
    <FilmStill :film="film" sizes="100vw" loading="eager" />
  </div>
</template>

<style scoped>
.film-screen {
  position: absolute;
  z-index: -1;
  inset: 0 0 var(--overlap, 0);
  overflow: hidden;
  background: var(--bg);
}

/* Dark where the words are, at the foot and along the top, and clear where the film is. */
.film-screen::after {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to bottom, oklch(from var(--bg) l c h / 0.75), transparent 8rem),
    linear-gradient(to top, var(--bg), oklch(from var(--bg) l c h / 0.6) 45%, transparent 90%),
    linear-gradient(to right, oklch(from var(--bg) l c h / 0.75), transparent 75%);
  content: "";
}
</style>
