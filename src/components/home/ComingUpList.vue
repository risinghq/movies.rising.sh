<script setup lang="ts">
import MediaLink from "@/components/media/MediaLink.vue";
import type { ComingUp } from "@/read-models/coming-up";
import { dayText } from "@/shared/dates";
import { tmdbImage } from "@/shared/tmdb-image";
import { episodeText } from "@/shared/tracking";

defineProps<{ items: ComingUp[] }>();
</script>

<template>
  <ul class="coming-up">
    <li v-for="{ media, day, episode } in items" :key="media.id">
      <MediaLink :slug="media.slug" class="title focus-ring">
        <img
          v-if="media.posterPath"
          :src="tmdbImage(media.posterPath, 'w92')"
          alt=""
          loading="lazy"
          decoding="async"
          class="poster"
        />
        <span v-else class="poster" />
        <span class="words">
          <span class="name">{{ media.title }}</span>
          <span class="when">
            <time :datetime="day">{{ dayText(day) }}</time> ·
            {{ episode ? episodeText(episode) : "film" }}
          </span>
        </span>
      </MediaLink>
    </li>
  </ul>
</template>

<style scoped>
.coming-up {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
  gap: 0.5rem 1rem;
  margin: 0;
  padding: 0;
  font-family: var(--font-mono, monospace);
  list-style: none;
}

.title {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-radius: 0.375rem;
  color: var(--fg);
  text-decoration: none;
}

.poster {
  flex: none;
  inline-size: 2.5rem;
  block-size: 3.75rem;
  border-radius: 0.25rem;
  background: var(--bg-elevated);
  object-fit: cover;
}

.words {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-inline-size: 0;
}

.name {
  overflow: hidden;
  font-size: 0.875rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.when {
  color: var(--fg-subtle);
  font-size: 0.75rem;
}

@media (hover: hover) and (pointer: fine) {
  .title:hover .name {
    color: var(--accent);
  }
}
</style>
