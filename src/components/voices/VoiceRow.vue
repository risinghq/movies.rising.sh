<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import PosterCard from "@/components/media/PosterCard.vue";
import type { VoiceRow } from "@/read-models/voice-rows";
import { yearOf } from "@/shared/format-media";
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
      <h3 class="font-mono text-base font-medium leading-snug">
        <Link :href="href" class="rounded text-fg transition-colors hover:text-accent focus-ring">
          {{ voice.name }}
        </Link>
      </h3>
      <p class="font-sans text-sm leading-relaxed text-fg-muted text-pretty">{{ voice.about }}</p>
      <HostFaces v-if="voice.hosts.length" :hosts="voice.hosts" class="mt-1" />
      <Link
        :href="href"
        class="inline-flex min-h-11 items-center rounded font-mono text-xs text-accent hover:underline underline-offset-3 focus-ring sm:min-h-6"
      >
        {{ counts }}
      </Link>
    </div>

    <ul class="films" :aria-label="`newest films on ${voice.name}`">
      <li v-for="film in voice.films" :key="film.mediaId">
        <PosterCard
          :title="film.title"
          :year="yearOf(film.releaseDate)"
          :poster-path="film.posterPath"
          :slug="film.slug"
        />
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
  grid-auto-columns: 6.5rem;
  grid-auto-flow: column;
  gap: 0.75rem;
  overflow-x: auto;
  scrollbar-width: none;
}

@media (width >= 48rem) {
  .voice {
    grid-template-columns: 16rem minmax(0, 1fr);
    column-gap: 2.5rem;
  }

  .films {
    grid-auto-flow: row;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 1rem;
    overflow-x: visible;
  }
}
</style>
