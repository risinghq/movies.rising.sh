<script setup lang="ts">
import Poster from "@/components/media/Poster.vue";
import PersonFace from "@/components/voices/PersonFace.vue";
import type { CraftPerson } from "@/domain/catalog/crafts";
import { tmdbImage } from "@/shared/tmdb-image";

/** People by their films: many of them have no photo, and all of them have work. */
defineProps<{ people: readonly CraftPerson[] }>();

function toSpeaker({ name, slug, profilePath }: CraftPerson) {
  const face = profilePath && tmdbImage(profilePath, "w185");
  return { name, face, href: `/person/${slug}` };
}
</script>

<template>
  <ol class="people">
    <li v-for="person in people" :key="person.slug">
      <a :href="`/person/${person.slug}`" class="person focus-ring">
        <span class="films" aria-hidden="true">
          <Poster
            v-for="film in person.films"
            :key="film.id"
            :path="film.posterPath"
            :title="film.title"
            size="w185"
          />
        </span>
        <PersonFace :person="toSpeaker(person)" :size="44" />
        <span class="name">{{ person.name }}</span>
      </a>
    </li>
  </ol>
</template>

<style scoped>
.people {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
  gap: 2rem 1.5rem;
}

.person {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem;
  border-radius: 0.5rem;
}

.films {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.375rem;
}

.name {
  overflow-wrap: anywhere;
  font-family: var(--font-mono, monospace);
  font-size: 0.875rem;
  line-height: 1.4;
  transition: color 150ms ease-out;
}

@media (hover: hover) and (pointer: fine) {
  .person:hover .name {
    color: var(--accent);
  }
}
</style>
