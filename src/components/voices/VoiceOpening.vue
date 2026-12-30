<script setup lang="ts">
import type { Opinion } from "@/read-models/opinions";
import OpinionReel from "@/islands/OpinionReel.vue";
import { Island } from "@/pages-runtime/Island";

/** A voice's header on top of the films it talks about. */
defineProps<{ opinions: readonly Opinion[] }>();
</script>

<template>
  <section class="opening" aria-label="what they say">
    <div class="header" data-ground="dark">
      <div class="container pt-6 pb-16 sm:pt-8">
        <slot />
      </div>
    </div>
    <Island :of="OpinionReel" :opinions="opinions" one-voice />
  </section>
</template>

<style scoped>
/* The header, the words and the strip of films: the reel lies under all three rows
   and takes them as its own, so its words start where the header ends. */
.opening {
  --reel-area: 1 / 1 / -1 / -1;
  --reel-rows: subgrid;
  --reel-height: 0;
  --scene-start: 0rem;

  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-block-size: min(92svh, 56rem);
}

.header {
  z-index: 1;
  grid-area: 1 / 1;
  background: linear-gradient(to bottom, oklch(from var(--bg) l c h / 0.88) 40%, transparent);
  color: var(--fg);
}
</style>
