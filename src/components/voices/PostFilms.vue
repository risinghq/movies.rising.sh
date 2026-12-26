<script setup lang="ts">
import { Link } from "@void/vue";
import type { FeaturedTalk } from "@/read-models/film-talk";
import PosterCard from "@/components/media/PosterCard.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";

/** The other films of the post that a film's page quotes. */
defineProps<{ talk: FeaturedTalk }>();
</script>

<template>
  <section class="flex flex-col gap-4">
    <SectionTitle>
      also in
      <component
        :is="talk.post.slug ? Link : 'a'"
        :href="talk.post.slug ? `/voices/${talk.voice.slug}/${talk.post.slug}` : talk.post.url"
        class="detail-link"
        >{{ talk.post.title }}</component
      >, {{ talk.voice.name }}
    </SectionTitle>

    <ul class="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-8">
      <!-- Two full rows on a phone. The post's page has the rest. -->
      <li v-for="film in talk.otherFilms" :key="film.slug" class="max-sm:nth-[n+7]:hidden">
        <PosterCard :slug="film.slug" :title="film.title" :poster-path="film.posterPath" />
      </li>
    </ul>
  </section>
</template>
