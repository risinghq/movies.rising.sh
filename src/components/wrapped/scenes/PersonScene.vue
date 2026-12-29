<script setup lang="ts">
import { computed } from "vue";
import { facePicture, posterPicture } from "../story-pictures";

/** One face: the whole of an upright screen, and one side of a wide one. */
const props = defineProps<{
  profilePath: string | null;
  /** Stands in for a face nobody has a picture of. */
  posterPath: string | null;
  mirrored: boolean;
}>();

const picture = computed(() => {
  if (props.profilePath) return facePicture(props.profilePath);
  return props.posterPath && posterPicture(props.posterPath);
});
</script>

<template>
  <div class="person-scene" :class="{ mirrored }" aria-hidden="true">
    <div v-if="picture" class="push"><img :src="picture" alt="" class="face" /></div>
  </div>
</template>

<style scoped>
.person-scene {
  --veil: oklch(from var(--surface) l c h / 0.75);
  --under-controls:
    linear-gradient(to bottom, var(--veil), transparent 8rem),
    linear-gradient(to top, var(--veil), transparent 8rem);

  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
}

.face {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  object-position: 50% 20%;
}

.person-scene::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, var(--surface), transparent 65%), var(--under-controls);
  content: "";
}

@media (orientation: portrait) {
  .person-scene {
    aspect-ratio: 2 / 3;
    inset-block-end: auto;
    max-block-size: 100%;
  }
}

@media (orientation: landscape) {
  .person-scene {
    inset-inline-start: 50%;
  }

  .mirrored {
    inset-inline: 0 50%;
  }

  .person-scene::after {
    background: linear-gradient(to right, var(--surface), transparent 30%), var(--under-controls);
  }

  .mirrored::after {
    background: linear-gradient(to left, var(--surface), transparent 30%), var(--under-controls);
  }
}

/* On a short screen the words stand over the middle of the picture. */
@media (orientation: portrait) and (height < 42rem) {
  .person-scene::after {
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

  .face {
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
