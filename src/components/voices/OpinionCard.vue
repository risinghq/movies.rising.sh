<script setup lang="ts">
import { computed, ref } from "vue";
import { Link } from "@void/vue";
import type { Opinion } from "@/read-models/opinions";
import MediaLink from "@/components/media/MediaLink.vue";
import { yearOf } from "@/shared/format-media";
import { isHeard, mainText } from "@/shared/spoken-words";
import { tmdbImage } from "@/shared/tmdb-image";
import QuoteStage from "./QuoteStage.vue";
import QuoteTeaser from "./QuoteTeaser.vue";

const props = defineProps<{
  opinion: Opinion;
  /** The film to offer once this one's quotes end. */
  nextFilm?: string;
}>();
const emit = defineEmits<{ next: [] }>();

const stage = ref<InstanceType<typeof QuoteStage> | null>(null);
const heard = computed(() => props.opinion.quotes.filter(isHeard));

const source = computed(() => {
  const { post, voice } = props.opinion;
  return post.slug
    ? { href: `/voices/${voice.slug}/${post.slug}`, label: post.title, detail: voice.name }
    : { href: `/voices/${voice.slug}`, label: voice.name, detail: null };
});

defineExpose({ play: () => stage.value?.play() });
</script>

<template>
  <article class="opinion">
    <MediaLink :slug="opinion.film.slug" class="poster" tabindex="-1" aria-hidden="true">
      <img
        v-if="opinion.film.posterPath"
        :src="tmdbImage(opinion.film.posterPath, 'w342')"
        alt=""
        loading="lazy"
        decoding="async"
        class="aspect-2/3 w-full rounded-md object-cover"
      />
    </MediaLink>

    <header class="flex min-w-0 flex-col gap-1">
      <h3 class="truncate text-base font-medium leading-snug text-fg">
        <MediaLink
          :slug="opinion.film.slug"
          class="rounded transition-colors hover:text-accent focus-ring"
        >
          {{ opinion.film.title }}
        </MediaLink>
        <span class="ml-1.5 text-xs font-normal text-fg-subtle">
          {{ yearOf(opinion.film.releaseDate) }}
        </span>
      </h3>
      <Link
        :href="source.href"
        class="inline-flex min-h-11 max-w-full items-center gap-1.5 self-start rounded text-sm text-fg transition-colors hover:text-accent focus-ring sm:min-h-6"
      >
        <span class="truncate">
          <span class="underline decoration-fg-subtle underline-offset-4">{{ source.label }}</span>
          <span v-if="source.detail" class="ml-2 text-xs text-fg-muted">{{ source.detail }}</span>
        </span>
        <span class="i-lucide:arrow-right size-4 shrink-0 text-accent" aria-hidden="true" />
      </Link>
    </header>

    <QuoteStage
      v-if="heard.length"
      ref="stage"
      class="quote"
      :quotes="heard"
      :film="opinion.film"
      :language="opinion.voice.language"
      :next-film="nextFilm"
      @next="emit('next')"
    >
      <template #rest="{ quote }">
        <QuoteTeaser :quote="quote" :language="opinion.voice.language" />
      </template>
    </QuoteStage>
    <blockquote
      v-else
      :lang="opinion.voice.language"
      class="quote text-pretty font-sans text-lg leading-snug text-fg"
    >
      “{{ mainText(opinion.quotes[0].lines) }}”
    </blockquote>
  </article>
</template>

<style scoped>
.opinion {
  --face-size: 3.5rem;
  --phrase-size: 1.25rem;

  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  gap: 1rem;
  align-items: start;
}

.quote {
  grid-column: 1 / -1;
}

@media (width >= 40rem) {
  .opinion {
    grid-template-columns: 9rem minmax(0, 1fr);
    column-gap: 1.25rem;
  }

  .poster {
    grid-row: 1 / span 2;
  }

  .quote {
    grid-column: 2;
  }
}
</style>
