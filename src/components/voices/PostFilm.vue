<script setup lang="ts">
import { computed } from "vue";
import type { Props as PostPage } from "../../../pages/voices/[slug]/[post].server";
import MediaLink from "@/components/media/MediaLink.vue";
import { yearOf } from "@/shared/format-media";
import { tmdbImage } from "@/shared/tmdb-image";
import { minutesText } from "@/shared/voices";
import QuoteCard from "./QuoteCard.vue";
import WatchedButton from "./WatchedButton.vue";

const props = defineProps<{
  title: PostPage["titles"][number];
  postUrl: string;
  language: string;
}>();

const details = computed(() =>
  [
    yearOf(props.title.releaseDate),
    props.title.talkSeconds ? `${minutesText(props.title.talkSeconds)} in this episode` : null,
  ]
    .filter(Boolean)
    .join(" · "),
);
</script>

<template>
  <section :id="title.slug ?? undefined" class="film">
    <MediaLink :slug="title.slug" class="poster">
      <img
        v-if="title.posterPath"
        :src="tmdbImage(title.posterPath, 'w342')"
        :alt="`${title.title} poster`"
        loading="lazy"
        decoding="async"
        class="aspect-2/3 w-full rounded-md object-cover"
      />
    </MediaLink>

    <header class="flex min-w-0 flex-col items-start gap-2">
      <h2 class="text-lg font-medium leading-tight text-fg">
        <MediaLink
          :slug="title.slug"
          class="rounded transition-colors hover:text-accent focus-ring"
        >
          {{ title.title }}
        </MediaLink>
      </h2>
      <p v-if="details" class="text-xs text-fg-subtle">{{ details }}</p>
      <p
        v-if="title.overview"
        class="line-clamp-3 max-w-prose font-sans text-sm leading-relaxed text-fg-muted"
      >
        {{ title.overview }}
      </p>
      <WatchedButton :media="title.mediaId" :media-type="title.mediaType" :status="title.status" />
    </header>

    <div v-if="title.quotes.length" class="quotes">
      <QuoteCard
        v-for="quote in title.quotes"
        :key="quote.id"
        :quote="quote"
        :post-url="postUrl"
        :language="language"
      />
    </div>
  </section>
</template>

<style scoped>
.film {
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  gap: 1.5rem 1rem;
  align-items: start;
  scroll-margin-block-start: 5rem;
}

.quotes {
  display: flex;
  flex-direction: column;
  grid-column: 1 / -1;
  gap: 2.25rem;
}

@media (width >= 48rem) {
  .film {
    grid-template-columns: 11rem minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    column-gap: 2rem;
  }

  .poster {
    grid-row: 1 / span 2;
  }

  .quotes {
    grid-column: 2;
  }
}
</style>
