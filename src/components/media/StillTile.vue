<script setup lang="ts">
import FilmStill from "./FilmStill.vue";

type Film = { posterPath: string | null; backdropPath: string | null };

/**
 * The card that opens a page about films: a still with words on it. With more
 * than one film, the card goes through them while a mouse is on it.
 */
defineProps<{
  href: string;
  name: string;
  films: readonly Film[];
  /** The width the card shows at, as the `sizes` of an image. */
  sizes: string;
}>();
defineSlots<{
  /** Faces, over the name. */
  faces?: () => unknown;
  /** What to know before opening it, under the name. */
  default?: () => unknown;
}>();
</script>

<template>
  <a :href="href" class="tile focus-ring" data-ground="dark">
    <span class="stills">
      <FilmStill
        v-for="(film, index) in films"
        :key="index"
        :film="film"
        :sizes="sizes"
        class="still"
        :class="{ next: index > 0 }"
        :style="{ '--turn': index }"
      />
    </span>
    <span class="words">
      <slot name="faces" />
      <span class="name">{{ name }}</span>
      <slot />
    </span>
  </a>
</template>

<style scoped>
/* `clip`, since `hidden` would make the card the scroller that its still follows. */
.tile {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  aspect-ratio: var(--tile-ratio, 16 / 9);
  overflow: clip;
  border-radius: 0.75rem;
  background: var(--bg-elevated);
  color: var(--fg);
}

.tile > * {
  grid-area: 1 / 1;
  min-block-size: 0;
}

/* The still fades out itself: a shade over it leaves a bright line at the rounded corners. */
.stills {
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  mask-image: linear-gradient(to top, transparent, rgb(0 0 0 / 0.15) 35%, black 85%);
}

.still {
  grid-area: 1 / 1;
}

/* Without a box the browser does not fetch it. */
.next {
  display: none;
}

.words {
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 0.25rem;
  padding: 1rem;
  overflow-wrap: anywhere;
}

.name {
  font-family: var(--font-sans, sans-serif);
  font-size: var(--tile-name-size, 1.125rem);
  font-weight: 500;
  line-height: 1.25;
  transition: color 150ms ease-out;
}

@media (hover: hover) and (pointer: fine) {
  .tile:hover .name {
    color: var(--accent);
  }
}

@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .stills {
    transition: scale 400ms ease-out;
  }

  .tile:hover .stills {
    scale: 1.03;
  }

  .next {
    opacity: 0;
    transition:
      opacity 300ms ease-out,
      display 300ms allow-discrete;
  }

  /* The picture gets its box at once, so it is fetched before its turn comes. */
  .tile:hover .next {
    display: block;
    opacity: 1;
    transition-duration: 600ms, 0s;
    transition-delay: calc(var(--turn) * 1.8s - 1s), 0s;

    @starting-style {
      opacity: 0;
    }
  }
}

/* The still drifts a little inside the card as the page scrolls. */
@media (width >= 48rem) and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .stills {
      animation: drift linear both;
      animation-timeline: view();
    }
  }
}

/* Larger than the card by what it moves, so no edge shows. */
@keyframes drift {
  from {
    transform: translateY(-3%) scale(1.07);
  }

  to {
    transform: translateY(3%) scale(1.07);
  }
}
</style>
