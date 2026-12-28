<script setup lang="ts">
import type { SoundtrackClip } from "./story-music";
import StoryShare from "./StoryShare.vue";
import type { StorySlide } from "./story";

defineProps<{
  slide: StorySlide;
  /** The slide still shows its question. */
  asks: boolean;
  atStart: boolean;
  atEnd: boolean;
  nowPlaying: SoundtrackClip | null;
  overviewHref: string;
  shareUrl: string | null;
  shareFooter: string;
}>();
defineEmits<{ previous: []; next: [] }>();
</script>

<template>
  <footer class="story-footer">
    <button v-if="asks" type="button" class="text-button" @click="$emit('next')">
      show the answer
    </button>
    <template v-else>
      <StoryShare
        v-if="shareUrl"
        :slide="slide"
        :url="shareUrl"
        :footer="shareFooter"
        :prominent="atEnd"
      />
      <a v-if="atEnd" :href="overviewHref" class="text-button">see the whole year</a>
      <a
        v-else-if="nowPlaying"
        :href="nowPlaying.link"
        target="_blank"
        rel="noopener"
        class="playing"
      >
        <span class="i-lucide:music shrink-0" aria-hidden="true" />
        <span class="track"
          >{{ nowPlaying.film }} · {{ nowPlaying.track }}, {{ nowPlaying.artist }}</span
        >
      </a>
    </template>

    <div class="arrows">
      <button
        type="button"
        class="arrow"
        aria-label="previous slide"
        :disabled="atStart"
        @click="$emit('previous')"
      >
        <span class="i-lucide:arrow-left" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="arrow"
        aria-label="next slide"
        :disabled="atEnd"
        @click="$emit('next')"
      >
        <span class="i-lucide:arrow-right" aria-hidden="true" />
      </button>
    </div>
  </footer>
</template>

<style scoped>
.story-footer {
  position: absolute;
  z-index: 3;
  inset: auto 0 0;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0 var(--story-gutter) max(1rem, env(safe-area-inset-bottom));
  font-size: 0.875rem;
  pointer-events: none;
}

.story-footer > * {
  pointer-events: auto;
}

.text-button,
.playing {
  display: flex;
  min-inline-size: 0;
  min-block-size: 2.75rem;
  align-items: center;
  gap: 0.5rem;
}

.text-button {
  text-decoration: underline;
  text-underline-offset: 0.3em;
}

.track {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.text-button {
  white-space: nowrap;
}

.arrows {
  display: none;
}

.arrow {
  display: grid;
  inline-size: 2.75rem;
  block-size: 2.75rem;
  border: 1px solid color-mix(in oklab, currentColor 35%, transparent);
  border-radius: 50%;
  font-size: 1.125rem;
  place-items: center;
}

.arrow:disabled {
  opacity: 0.35;
}

.text-button:focus-visible,
.playing:focus-visible,
.arrow:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* A finger taps the sides of the screen. A pointer gets something to aim at. */
@media (hover: hover) and (pointer: fine) and (width >= 32rem) {
  .arrows {
    display: flex;
    gap: 0.5rem;
    margin-inline-start: auto;
  }

  .arrow:not(:disabled):hover {
    background: color-mix(in oklab, currentColor 15%, transparent);
  }
}
</style>
