<script setup lang="ts">
import type { Props as PostPage } from "../../../pages/voices/[slug]/[post].server";
import { playClip } from "@/composables/useClipPlayer";
import { tmdbImage } from "@/shared/tmdb-image";
import { minutesText } from "@/shared/voices";

type Title = PostPage["titles"][number];

defineProps<{ titles: readonly Title[] }>();

function playFirstQuote(title: Title) {
  const clip = title.quotes.find((quote) => quote.audio)?.audio;
  if (clip) playClip(clip);
}
</script>

<template>
  <nav aria-label="films in this episode" class="shelf">
    <ul class="row">
      <li
        v-for="title in titles"
        :key="title.mediaId"
        class="place"
        :style="{ '--minutes': (title.talkSeconds ?? 0) / 60 }"
      >
        <a :href="`#${title.slug}`" class="spine focus-ring" @click="playFirstQuote(title)">
          <img
            v-if="title.posterPath"
            :src="tmdbImage(title.posterPath, 'w342')"
            alt=""
            decoding="async"
          />
          <span class="name">{{ title.title }}</span>
          <span v-if="title.talkSeconds" class="time">
            {{ minutesText(title.talkSeconds) }}
          </span>
        </a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.shelf {
  border-block-end: 1px solid var(--border-hover);
  overflow-x: auto;
}

.row {
  display: flex;
  gap: 3px;
  block-size: 17rem;
  /* Room for a spine to rise without being cut off. */
  padding: 1rem 3px 0;
}

.place {
  /* The same width for a minute on every shelf, until the screen is too narrow. */
  flex: 0 1 calc(var(--minutes) * 0.4rem);
  min-inline-size: 2.875rem;
}

/* The place keeps still and takes the pointer, so a rising spine does not slip
   out from under it. */
.spine {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  block-size: 100%;
  overflow: hidden;
  border-radius: 3px 3px 0 0;
  padding: 0.875rem 0.25rem 0.625rem;
  background: oklch(0.3 0 0);
  color: white;
  text-decoration: none;
}

.spine img {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  /* Only the poster's colours: its lettering would fight the spine's name. */
  filter: blur(14px) saturate(1.3);
  transform: scale(1.4);
}

.spine::after {
  position: absolute;
  inset: 0;
  background: oklch(0 0 0 / 0.5);
  box-shadow:
    inset 1px 0 oklch(1 0 0 / 0.18),
    inset -1px 0 oklch(0 0 0 / 0.4);
  content: "";
}

.name,
.time {
  position: relative;
  z-index: 1;
}

.name {
  flex: 1;
  min-height: 0;
  /* Two lines of a long name. */
  max-width: 2.4em;
  overflow: hidden;
  font-size: 0.875rem;
  line-height: 1.2;
  text-wrap: balance;
  writing-mode: vertical-rl;
}

.time {
  font-size: 0.6875rem;
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .spine {
    transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .place:hover .spine {
    transform: translateY(-0.75rem);
  }

  .place:has(+ .place:hover) .spine,
  .place:hover + .place .spine {
    transform: translateY(-0.25rem);
  }
}
</style>
