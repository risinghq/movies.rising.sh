<script setup lang="ts">
import { computed } from "vue";
import type { StoryFilm } from "../story";
import { filmPicture, UPRIGHT } from "../story-pictures";

/** One film over the whole screen, dark at the bottom where the words are. */
const props = defineProps<{ film: StoryFilm }>();

const picture = computed(() => filmPicture(props.film));
</script>

<template>
  <div class="film-scene" aria-hidden="true">
    <picture v-if="picture" class="push">
      <source :media="UPRIGHT" :srcset="picture.upright" />
      <img :src="picture.wide" alt="" class="still" />
    </picture>
  </div>
</template>

<style scoped>
.film-scene {
  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
}

.film-scene::after {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to top, var(--surface), transparent 65%),
    linear-gradient(to bottom, oklch(from var(--surface) l c h / 0.7), transparent 8rem);
  content: "";
}

.still {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  object-position: 50% 20%;
}

/* An upright poster is shown whole, and the words start where it fades. */
@media (orientation: portrait) {
  .film-scene {
    aspect-ratio: 2 / 3;
    inset-block-end: auto;
    max-block-size: 100%;
  }
}

/* The words climb out of the dark foot on a wide screen, so the side they stand on is dark too. */
@media (orientation: landscape) {
  .film-scene::before {
    position: absolute;
    z-index: 1;
    background: linear-gradient(to right, oklch(from var(--surface) l c h / 0.8), transparent 60%);
    content: "";
    inset: 0;
  }
}

/* On a short screen the words stand over the middle of the picture. */
@media (orientation: portrait) and (height < 42rem) {
  .film-scene::after {
    background:
      linear-gradient(to top, var(--surface) 25%, transparent 95%),
      linear-gradient(to bottom, oklch(from var(--surface) l c h / 0.7), transparent 8rem);
  }
}

.push {
  display: block;
  block-size: 100%;
}

@media (prefers-reduced-motion: no-preference) {
  /* The camera goes on moving in, slowly, for as long as the slide is open. */
  .push {
    animation: push 16s ease-in-out infinite alternate;
    transform-origin: 50% 30%;
  }

  .still {
    animation: focus 1.4s var(--ease-out) var(--reveal) backwards;
  }
}

@keyframes push {
  to {
    transform: scale(1.14);
  }
}

/* A close-up nobody can name, until the lens finds it. */
@keyframes focus {
  from {
    filter: blur(16px) brightness(0.6);
    transform: scale(1.7);
  }
}
</style>
