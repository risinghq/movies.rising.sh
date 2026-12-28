<script setup lang="ts">
import type { SharedTitle } from "@/domain/voices/voices";
import Poster from "@/components/media/Poster.vue";
import { mediaPagePath } from "@/shared/media-page";
import { countText } from "@/shared/voices";

/** Films that several voices came to. The first is the largest. */
defineProps<{ films: readonly SharedTitle[] }>();

const names = new Intl.ListFormat("en");

function countOf({ episodeCount, voices }: SharedTitle, isFirst: boolean) {
  const episodes = countText(episodeCount, "episode");
  return isFirst ? `${episodes} of ${names.format(voices)}` : episodes;
}
</script>

<template>
  <ol class="films">
    <li v-for="(film, index) in films" :key="film.slug" class="film">
      <a :href="mediaPagePath(film.slug, 'talk')" class="link focus-ring">
        <Poster
          :path="film.posterPath"
          :title="film.title"
          :size="index === 0 ? 'w780' : 'w342'"
          class="poster"
        />
        <span class="name">{{ film.title }}</span>
        <span class="count">{{ countOf(film, index === 0) }}</span>
      </a>
    </li>
  </ol>
</template>

<style scoped>
.films {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.25rem 0.75rem;
}

.film:first-child {
  grid-area: span 2 / span 2;
}

.link {
  display: flex;
  flex-direction: column;
  block-size: 100%;
  border-radius: 0.5rem;
  font-family: var(--font-mono, monospace);
}

/* As tall as the two rows beside it. */
.film:first-child .poster {
  flex: 1;
  aspect-ratio: auto;
}

.name,
.count {
  overflow: hidden;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.name {
  margin-block-start: 0.5rem;
  font-size: 0.8125rem;
  transition: color 150ms ease-out;
}

.count {
  color: var(--fg-subtle);
  font-size: 0.75rem;
}

.film:first-child .count {
  white-space: normal;
}

@media (hover: hover) and (pointer: fine) {
  .link:hover .name {
    color: var(--accent);
  }
}

@media (width >= 48rem) {
  .films {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 1.5rem 1rem;
  }
}
</style>
