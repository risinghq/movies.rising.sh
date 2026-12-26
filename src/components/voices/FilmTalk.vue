<script setup lang="ts">
import { Link } from "@void/vue";
import type { FeaturedTalk } from "@/read-models/film-talk";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import QuoteStage from "./QuoteStage.vue";
import QuoteTeaser from "./QuoteTeaser.vue";

defineProps<{
  talk: FeaturedTalk;
  film: { slug: string; title: string; posterPath: string | null };
}>();
</script>

<template>
  <section class="film-talk">
    <header class="flex items-baseline justify-between gap-4">
      <SectionTitle>what they say</SectionTitle>
      <Link
        :href="`/media/${film.slug}/talk`"
        class="rounded font-mono text-xs text-accent hover:underline underline-offset-3 focus-ring"
      >
        all the talk
      </Link>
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
