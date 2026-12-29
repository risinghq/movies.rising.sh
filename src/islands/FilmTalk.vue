<script setup lang="ts">
import type { FeaturedTalk } from "@/read-models/film-talk";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import QuoteStage from "@/components/voices/QuoteStage.vue";
import QuoteTeaser from "@/components/voices/QuoteTeaser.vue";

defineProps<{
  talk: FeaturedTalk;
  film: { slug: string; title: string; posterPath: string | null };
}>();
</script>

<template>
  <section class="film-talk">
    <header class="flex items-baseline justify-between gap-4">
      <SectionTitle>what they say</SectionTitle>
      <a :href="`/media/${film.slug}/talk`" class="accent-link" data-tab>all the talk</a>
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
  </section>
</template>

<style scoped>
.film-talk {
  --phrase-size: 1.25rem;

  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
}
</style>
