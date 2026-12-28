<script setup lang="ts">
import { computed } from "vue";
import Poster from "@/components/media/Poster.vue";
import type { VoiceTile } from "@/read-models/voice-tiles";
import { countText } from "@/shared/voices";
import PersonFace from "./PersonFace.vue";

/** A show or a person, opened as a whole. */
const props = defineProps<{ voice: VoiceTile }>();

const isShow = computed(() => props.voice.kind === "show");
const counts = computed(() => {
  const { titleCount, postCount } = props.voice;
  const titles = countText(titleCount, "title");
  return isShow.value ? `${titles} in ${countText(postCount, "episode")}` : titles;
});
</script>

<template>
  <article class="tile">
    <div class="films" aria-hidden="true">
      <Poster
        v-for="film in voice.films"
        :key="film.mediaId"
        :path="film.posterPath"
        :title="film.title"
        size="w185"
      />
    </div>

    <h3 class="name">
      <a :href="`/voices/${voice.slug}`" class="link">{{ voice.name }}</a>
    </h3>
    <p class="about">{{ voice.about }}</p>

    <div v-if="voice.hosts.length" class="hosts" aria-hidden="true">
      <PersonFace v-for="host in voice.hosts" :key="host.href" :person="host" :size="44" />
    </div>
    <div class="details">
      <p>{{ counts }}</p>
      <p v-if="isShow && voice.latest" class="latest">latest: {{ voice.latest }}</p>
    </div>
  </article>
</template>

<style scoped>
.tile {
  position: relative;
  display: flex;
  flex-direction: column;
  block-size: 100%;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 0.75rem;
  padding: 1.25rem;
  background: var(--bg-subtle);
  transition: border-color 150ms ease-out;
}

/* The films run past the edge, as the first of many. */
.films {
  display: grid;
  grid-auto-columns: 5.5rem;
  grid-auto-flow: column;
  gap: 0.5rem;
  margin: 0 -1.25rem 1.25rem 0;
  overflow: hidden;
}

.name {
  overflow-wrap: anywhere;
  font-size: 1.375rem;
  font-weight: 500;
}

/* The whole tile is the link. */
.link::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  content: "";
}

.about {
  margin-block-start: 0.5rem;
  color: var(--fg-muted);
  font-size: 0.9375rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.hosts {
  display: flex;
  margin-block-start: 1rem;
}

.hosts > :not(:first-child) {
  margin-inline-start: -0.5rem;
}

.hosts > * {
  outline: 2px solid var(--bg-subtle);
}

.details {
  margin-block-start: auto;
  padding-block-start: 1rem;
  color: var(--fg-subtle);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
}

.latest {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .tile:hover {
    border-color: var(--border-hover);
  }

  .tile:hover .link {
    color: var(--accent);
  }
}
</style>
