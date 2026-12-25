<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { VoiceRow } from "@/read-models/voice-rows";
import { tmdbImage } from "@/shared/tmdb-image";
import { countText } from "@/shared/voices";
import HostFaces from "./HostFaces.vue";

const props = defineProps<{ voice: VoiceRow }>();

const href = computed(() => `/voices/${props.voice.slug}`);
const counts = computed(() => {
  const { kind, titleCount, postCount } = props.voice;
  const titles = countText(titleCount, "title");
  return kind === "show" ? `${titles} in ${countText(postCount, "episode")}` : titles;
});
</script>

<template>
  <article class="voice">
    <div class="flex min-w-0 flex-col items-start gap-2">
      <h3 class="text-base font-medium leading-snug">
        <Link :href="href" class="rounded text-fg transition-colors hover:text-accent focus-ring">
          {{ voice.name }}
        </Link>
      </h3>
      <p class="font-sans text-sm leading-relaxed text-fg-muted text-pretty">{{ voice.about }}</p>
      <HostFaces v-if="voice.hosts.length" :hosts="voice.hosts" class="mt-1" />
      <Link
        :href="href"
        class="inline-flex min-h-9 items-center gap-1.5 rounded text-xs quiet-link sm:min-h-0 sm:mt-1"
      >
        {{ counts }}
        <span class="i-lucide:arrow-right size-3.5" aria-hidden="true" />
      </Link>
    </div>

    <ul class="films" :aria-label="`newest films on ${voice.name}`">
      <li v-for="film in voice.films" :key="film.mediaId">
        <Link :href="`/media/${film.slug}`" :aria-label="film.title" class="film focus-ring">
          <img :src="tmdbImage(film.posterPath, 'w185')" alt="" loading="lazy" decoding="async" />
        </Link>
      </li>
    </ul>
  </article>
</template>

<style scoped>
.voice {
  display: grid;
  gap: 1rem;
  padding-block: 1.5rem;
}

/* On a phone the films scroll sideways, and the cut one shows that there are more. */
.films {
  display: grid;
  grid-auto-columns: 5.5rem;
  grid-auto-flow: column;
  gap: 0.5rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.film {
  display: block;
  overflow: hidden;
  border-radius: 0.25rem;
  background: var(--bg-elevated);
  aspect-ratio: 2 / 3;
}

.film:focus-visible {
  outline-offset: -2px;
}

.film img {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  transition: opacity 150ms ease-out;
}

@media (hover: hover) and (pointer: fine) {
  .film:hover img {
    opacity: 0.75;
  }
}

@media (width >= 48rem) {
  .voice {
    grid-template-columns: 18rem minmax(0, 1fr);
    align-items: center;
    column-gap: 2.5rem;
  }

  .films {
    grid-auto-flow: row;
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
}
</style>
