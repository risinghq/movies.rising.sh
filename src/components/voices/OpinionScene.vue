<script setup lang="ts">
import { computed, ref } from "vue";
import type { Opinion } from "@/read-models/opinions";
import MediaLink from "@/components/media/MediaLink.vue";
import { yearOf } from "@/shared/format-media";
import { isHeard, mainText } from "@/shared/spoken-words";
import QuoteStage from "./QuoteStage.vue";
import QuoteTeaser from "./QuoteTeaser.vue";

/** A film and what was said about it, set as large as subtitles in a cinema. */
const props = defineProps<{
  opinion: Opinion;
  /** The film to offer once this one's quotes end. */
  nextFilm?: string;
  /** Whether the page is about this voice, so its name need not be repeated. */
  oneVoice?: boolean;
}>();
const emit = defineEmits<{ next: [] }>();

const stage = ref<InstanceType<typeof QuoteStage> | null>(null);
const heard = computed(() => props.opinion.quotes.filter(isHeard));

const source = computed(() => {
  const { post, voice } = props.opinion;
  const label = props.oneVoice ? post.title : `${voice.name}, ${post.title}`;
  return post.slug
    ? { href: `/voices/${voice.slug}/${post.slug}`, label }
    : { href: `/voices/${voice.slug}`, label: voice.name };
});

defineExpose({ play: () => stage.value?.play() });
</script>

<template>
  <article class="opinion">
    <header class="font-mono">
      <h2 class="title">
        <MediaLink :slug="opinion.film.slug" class="rounded hover:text-accent focus-ring">
          {{ opinion.film.title }}
        </MediaLink>
        <span class="year">{{ yearOf(opinion.film.releaseDate) }}</span>
      </h2>
      <a :href="source.href" class="source quiet-link">{{ source.label }}</a>
    </header>

    <QuoteStage
      v-if="heard.length"
      ref="stage"
      :quotes="heard"
      :film="opinion.film"
      :language="opinion.voice.language"
      :next-film="nextFilm"
      variant="primary"
      @next="emit('next')"
    >
      <template #rest="{ quote }">
        <QuoteTeaser :quote="quote" :language="opinion.voice.language" />
      </template>
    </QuoteStage>
    <blockquote v-else :lang="opinion.voice.language" class="written">
      {{ mainText(opinion.quotes[0].lines) }}
    </blockquote>
  </article>
</template>

<style scoped>
.opinion {
  --face-size: 3rem;
  --phrase-size: 2.5rem;
  --unsaid: oklch(0.72 0 0);

  display: flex;
  flex-direction: column;
  gap: 1rem;
  text-shadow: 0 1px 12px oklch(0 0 0 / 0.6);
}

.title {
  overflow-wrap: anywhere;
  font-size: 1.25rem;
  font-weight: 500;
}

.year {
  margin-inline-start: 0.25rem;
  color: var(--fg-muted);
  font-size: 0.875rem;
  font-weight: 400;
}

.source {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
  border-radius: 0.25rem;
  font-size: 0.875rem;
}

.written {
  display: -webkit-box;
  overflow: hidden;
  max-inline-size: 42rem;
  margin: 0;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  font-size: clamp(1.375rem, 0.75rem + 3vw, 2.5rem);
  font-weight: 500;
  line-height: 1.3;
}

@media (width >= 48rem) {
  .source {
    min-block-size: 1.75rem;
  }
}
</style>
