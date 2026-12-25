<script setup lang="ts">
import { Link } from "@void/vue";
import type { FeaturedTalk } from "@/read-models/film-talk";
import { tmdbImage } from "@/shared/tmdb-image";
import QuoteStage from "./QuoteStage.vue";
import QuoteTeaser from "./QuoteTeaser.vue";

defineProps<{
  talk: FeaturedTalk;
  film: { slug: string; title: string; posterPath: string | null };
}>();
</script>

<template>
  <section class="film-talk">
    <header class="flex max-w-[42rem] items-baseline justify-between gap-4 font-mono">
      <h2 class="heading">what they say</h2>
      <Link :href="`/media/${film.slug}/talk`" class="quiet-link text-xs">all the talk</Link>
    </header>

    <QuoteStage
      :quotes="talk.quotes"
      :film="film"
      :post-url="talk.post.url"
      :language="talk.voice.language"
    >
      <template #rest="{ quote }">
        <QuoteTeaser :quote="quote" :language="talk.voice.language" />
      </template>
    </QuoteStage>

    <template v-if="talk.otherFilms.length">
      <p class="font-mono text-xs text-fg-muted">
        also in
        <Link :href="`/voices/${talk.voice.slug}/${talk.post.slug}`" class="detail-link">{{
          talk.post.title
        }}</Link
        >, {{ talk.voice.name }}
      </p>
      <ul class="films">
        <li v-for="other in talk.otherFilms" :key="other.slug">
          <Link :href="`/media/${other.slug}`" class="other-film focus-ring">
            <img
              v-if="other.posterPath"
              :src="tmdbImage(other.posterPath, 'w185')"
              alt=""
              loading="lazy"
              decoding="async"
              class="aspect-2/3 w-full rounded object-cover"
            />
            <span v-else class="aspect-2/3 w-full rounded bg-bg-elevated" aria-hidden="true" />
            <span class="line-clamp-2">{{ other.title }}</span>
          </Link>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.film-talk {
  --face-size: 3.5rem;
  --phrase-size: 1.25rem;

  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.heading {
  color: var(--fg-muted);
  font-size: 0.8125rem;
  font-weight: 500;
}

.films {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem 0.75rem;
  max-width: 48rem;
}

.other-film {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  border-radius: 0.25rem;
  color: var(--fg-muted);
  font-size: 0.75rem;
  line-height: 1.3;
}

@media (hover: hover) and (pointer: fine) {
  .other-film:hover {
    color: var(--fg);
  }
}

/* One row on a phone: the episode's page has the rest. */
@media (width < 48rem) {
  .films > :nth-child(n + 5) {
    display: none;
  }
}

@media (width >= 48rem) {
  .films {
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
}
</style>
