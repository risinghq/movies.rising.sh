<script setup lang="ts">
import { computed, ref } from "vue";
import type { Props as PostPage } from "../../../pages/voices/[slug]/[post].server";
import MediaLink from "@/components/media/MediaLink.vue";
import Poster from "@/components/media/Poster.vue";
import { yearOf } from "@/shared/format-media";
import { minutesText } from "@/shared/voices";
import { isHeard } from "@/shared/spoken-words";
import FilmActions from "./FilmActions.vue";
import QuoteStage from "./QuoteStage.vue";

const props = defineProps<{
  title: PostPage["titles"][number];
  postUrl: string;
  language: string;
  /** The film to offer once this one's quotes end. */
  nextFilm?: string;
}>();
const emit = defineEmits<{ next: [] }>();

const stage = ref<InstanceType<typeof QuoteStage> | null>(null);
const heardQuotes = computed(() => props.title.quotes.filter(isHeard));

const details = computed(() =>
  [
    yearOf(props.title.releaseDate),
    props.title.talkSeconds ? `${minutesText(props.title.talkSeconds)} in this episode` : null,
  ]
    .filter(Boolean)
    .join(" · "),
);

defineExpose({ play: () => stage.value?.play() });
</script>

<template>
  <section :id="title.slug ?? undefined" class="film">
    <MediaLink :slug="title.slug" class="poster" tabindex="-1" aria-hidden="true">
      <Poster :path="title.posterPath" :title="title.title" />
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
      <FilmActions :media="title.mediaId" :media-type="title.mediaType" :status="title.status" />
    </header>

    <QuoteStage
      v-if="heardQuotes.length"
      ref="stage"
      class="quotes"
      :quotes="heardQuotes"
      :film="title"
      :post-url="postUrl"
      :language="language"
      :next-film="nextFilm"
      @next="emit('next')"
    />
  </section>
</template>

<style scoped>
.film {
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  gap: 1.5rem 1rem;
  align-items: start;
  scroll-margin-block-start: 5rem;
  /* Out of view it costs no layout, and it keeps this height until it was seen once. */
  content-visibility: auto;
  contain-intrinsic-block-size: auto 31rem;
  /* The focus ring of a link at the edge. */
  overflow-clip-margin: 6px;
}

.quotes {
  grid-column: 1 / -1;
}

@media (width >= 48rem) {
  .film {
    grid-template-columns: 11rem minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    column-gap: 2rem;
    contain-intrinsic-block-size: auto 23rem;
  }

  .poster {
    grid-row: 1 / span 2;
  }

  .quotes {
    grid-column: 2;
  }
}
</style>
