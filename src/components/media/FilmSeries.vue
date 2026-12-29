<script setup lang="ts">
import type { FilmSeriesView } from "@/read-models/film-series";
import PosterCard from "@/components/media/PosterCard.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";

defineProps<{ series: FilmSeriesView }>();
</script>

<template>
  <section class="flex min-w-0 flex-col gap-4">
    <SectionTitle>{{ series.name }}</SectionTitle>

    <ol class="films">
      <li
        v-for="film in series.films"
        :key="film.slug"
        class="film"
        :class="{ current: film.isCurrent }"
      >
        <!-- The buttons above already say where the viewer is with this film. -->
        <PosterCard
          :slug="film.slug"
          :title="film.title"
          whole-title
          :poster-path="film.posterPath"
          :year="film.year"
          :seen="film.isSeen && !film.isCurrent"
          :aria-current="film.isCurrent ? 'page' : undefined"
        />
      </li>
    </ol>
  </section>
</template>

<style scoped>
/* On a phone the films scroll sideways, and the cut one shows that there are more. */
.films {
  display: grid;
  grid-auto-columns: 7rem;
  grid-auto-flow: column;
  gap: 0.75rem;
  overflow-x: auto;
  /* Room for the ring around the current film. */
  margin: -4px;
  padding: 4px;
  /* The film before the current one shows its edge. */
  scroll-padding-inline: 2.5rem;
  scrollbar-width: none;
}

.film {
  display: grid;
  min-inline-size: 0;
}

/* A long series opens on the film the page is about. */
.current {
  scroll-initial-target: nearest;
}

.current :deep(.poster-frame) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

@media (width >= 48rem) {
  .films {
    grid-auto-flow: row;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 1.5rem 1rem;
    overflow-x: visible;
  }
}

@media (width >= 64rem) {
  .films {
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
}
</style>
