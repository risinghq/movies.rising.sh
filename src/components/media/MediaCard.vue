<script setup lang="ts">
import { computed } from "vue";
import MediaLink from "./MediaLink.vue";
import Poster from "./Poster.vue";
import type { MediaType } from "@/domain/catalog/media";
import { yearOf } from "@/shared/format-media";

// The action stays outside the links, so its button never opens the film.
const props = defineProps<{
  title: string;
  mediaType: MediaType;
  posterPath?: string | null;
  releaseDate?: string | null;
  voteAverage?: number | null;
  slug?: string | null;
}>();

const facts = computed(() =>
  [yearOf(props.releaseDate), props.mediaType === "show" ? "show" : null]
    .filter(Boolean)
    .join(" · "),
);
</script>

<template>
  <article class="card flex min-w-0 flex-col gap-2 font-mono">
    <MediaLink :slug="slug" class="block rounded-lg focus-ring" tabindex="-1" aria-hidden="true">
      <Poster :path="posterPath" :title="title" />
    </MediaLink>

    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <MediaLink
        :slug="slug"
        class="rounded text-xs leading-snug text-fg line-clamp-2 transition-colors hover:text-accent focus-ring"
      >
        {{ title }}
      </MediaLink>

      <!-- At the foot of the card, so a row of cards lines up where a title wraps. -->
      <div
        class="flex min-h-7 items-center justify-between gap-2"
        :class="{ 'mt-auto': !$slots.note }"
      >
        <div
          class="flex min-w-0 flex-wrap items-center gap-x-2 text-xs leading-snug text-fg-subtle"
        >
          <slot name="meta">
            <span v-if="facts">{{ facts }}</span>
            <span
              v-if="voteAverage"
              class="inline-flex items-center gap-1"
              title="TMDB rating, out of 10"
            >
              <span class="i-lucide:star size-3" aria-hidden="true" />
              {{ voteAverage.toFixed(1) }}
            </span>
          </slot>
        </div>
        <slot name="action" />
      </div>

      <slot name="note" />
    </div>
  </article>
</template>

<style scoped>
.card {
  /* Out of view it costs no layout, and it keeps this height until it was seen once. */
  content-visibility: auto;
  contain-intrinsic-block-size: auto 16rem;
  /* The focus ring of a link at the edge. */
  overflow-clip-margin: 6px;
}
</style>
