<script lang="ts">
/** What the viewer can do now: start, answer, watch the slide being told, or share it and go on. */
export type StoryMode = "cover" | "asks" | "telling" | "told";
</script>

<script setup lang="ts">
import { leaveByLink } from "./story-exit";
import type { SoundtrackClip } from "./story-music";
import StoryShare from "./StoryShare.vue";
import type { StorySlide } from "./story";

defineProps<{
  slide: StorySlide;
  mode: StoryMode;
  atEnd: boolean;
  sound: boolean;
  nowPlaying: SoundtrackClip | null;
  overviewHref: string;
  shareUrl: string | null;
  shareFooter: string;
}>();
defineEmits<{ previous: []; next: []; start: [withSound: boolean] }>();
</script>

<template>
  <footer class="story-footer">
    <template v-if="mode === 'cover'">
      <button type="button" class="start" @click="$emit('start', true)">
        <span class="i-lucide:volume-2" aria-hidden="true" />
        start with sound
      </button>
      <button v-if="!sound" type="button" class="text-button" @click="$emit('start', false)">
        without
      </button>
    </template>
    <button v-else-if="mode === 'asks'" type="button" class="text-button" @click="$emit('next')">
      show the answer
    </button>
    <template v-else-if="mode === 'told'">
      <StoryShare
        v-if="shareUrl"
        :key="slide.id"
        :slide="slide"
        :url="shareUrl"
        :footer="shareFooter"
        :prominent="atEnd"
      />
      <a
        v-if="atEnd"
        :href="overviewHref"
        class="text-button"
        @click="leaveByLink($event, overviewHref)"
        >see the whole year</a
      >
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

    <div v-if="mode !== 'cover'" class="arrows">
      <button
        type="button"
        class="arrow previous"
        aria-label="previous slide"
        @click="$emit('previous')"
      >
        <span class="i-lucide:arrow-left" aria-hidden="true" />
      </button>
      <button
        v-if="!atEnd && mode !== 'asks'"
        type="button"
        class="arrow next"
        :class="{ ready: mode === 'told' }"
        aria-label="next slide"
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

/* Filled like the share button of the last slide: both are the next thing to do. */
.start {
  display: flex;
  min-block-size: 2.75rem;
  align-items: center;
  border-radius: 999px;
  background: var(--story-ink);
  color: var(--story-paper);
  font-weight: 600;
  gap: 0.5rem;
  padding-inline: 1.25rem;
}

.arrows {
  display: flex;
  gap: 0.5rem;
  margin-inline-start: auto;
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

.previous {
  display: none;
}

/* While a slide is being told, the arrow skips to its end. */
.next {
  opacity: 0.45;
  transition: opacity 0.3s var(--ease-out);
}

.next.ready {
  opacity: 1;
}

.start:focus-visible,
.text-button:focus-visible,
.playing:focus-visible,
.arrow:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* A finger taps the side of the screen to go back. A pointer gets something to aim at. */
@media (hover: hover) and (pointer: fine) and (width >= 32rem) {
  .previous {
    display: grid;
  }

  .arrow:hover {
    background: color-mix(in oklab, currentColor 15%, transparent);
  }
}
</style>
