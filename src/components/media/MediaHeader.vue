<script setup lang="ts">
import { computed } from "vue";
import ClippedText from "@/components/ui/ClippedText.vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import type { MediaSummary } from "@/shared/catalog";
import { yearOf } from "@/shared/format-media";
import { MEDIA_PAGES, mediaPagePath, type MediaPage } from "@/shared/media-page";
import Poster from "./Poster.vue";

const props = defineProps<{
  media: MediaSummary;
  page: MediaPage;
}>();
defineSlots<{
  /** Where the viewer is with the title. */
  default?: () => unknown;
}>();

const meta = computed(() =>
  [
    yearOf(props.media.releaseDate),
    props.media.mediaType,
    props.media.voteAverage ? `TMDB ${props.media.voteAverage.toFixed(1)}/10` : null,
  ].filter(Boolean),
);
</script>

<template>
  <header
    class="w-full container grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-4 pt-4 pb-5 sm:(grid-cols-[10rem_minmax(0,1fr)] grid-rows-[auto_auto_auto_1fr] gap-x-8 gap-y-4 pt-8 pb-7) lg:grid-cols-[13rem_minmax(0,1fr)]"
  >
    <Poster
      :path="media.posterPath"
      :title="media.title"
      loading="eager"
      class="self-start sm:row-span-4"
    />

    <div class="flex flex-col gap-1.5 sm:gap-2 min-w-0 self-end sm:self-start">
      <PageTitle>
        <a v-if="page !== 'overview'" :href="`/media/${media.slug}`" class="hover:text-accent">
          {{ media.title }}
        </a>
        <span v-else>{{ media.title }}</span>
      </PageTitle>
      <p v-if="meta.length" class="font-mono text-xs sm:text-[0.8125rem] text-fg-muted">
        {{ meta.join(" · ") }}
      </p>
      <p v-if="media.tagline" class="font-mono text-[0.8125rem] sm:text-sm italic">
        {{ media.tagline }}
      </p>
    </div>


    <ClippedText
      v-if="media.overview"
      class="col-span-2 sm:(col-span-1 col-start-2)"
      :text="media.overview"
    />

    <div class="col-span-2 sm:(col-span-1 col-start-2) min-w-0 pt-1">
      <slot />
    </div>
  </header>

  <div class="w-full bg-bg z-40 border-b border-border" data-testid="media-subheader">
    <div class="w-full container">
      <nav
        aria-label="title navigation"
        class="flex max-w-full gap-4 sm:gap-6 -mb-px overflow-x-auto font-mono text-[0.8125rem] sm:text-[0.9375rem] media-nav"
      >
        <a
          v-for="tab in MEDIA_PAGES"
          :key="tab"
          :href="mediaPagePath(media.slug, tab)"
          :aria-current="page === tab ? 'page' : undefined"
          class="shrink-0 decoration-none border-b-2 pt-3 pb-2.5 sm:px-0.5 hover:border-accent/50 focus-visible:[outline-offset:-2px]!"
          :class="page === tab ? 'border-accent text-accent!' : 'border-transparent'"
        >
          {{ tab }}
        </a>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.media-nav {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.media-nav::-webkit-scrollbar {
  display: none;
}
</style>
