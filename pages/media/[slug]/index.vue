<script setup lang="ts">
import type { Props } from "./index.server";
import MediaHeader from "@/components/media/MediaHeader.vue";
import TitleDetails from "@/components/media/TitleDetails.vue";
import PostFilms from "@/components/voices/PostFilms.vue";
import FilmTalk from "@/islands/FilmTalk.vue";
import ShowOverview from "@/islands/ShowOverview.vue";
import TitleTracker from "@/islands/TitleTracker.vue";
import { Island } from "@/pages-runtime/Island";
import { mediaPagePath } from "@/shared/media-page";

defineProps<Props>();
</script>

<template>
  <main class="flex-1 pb-10 sm:pb-16">
    <!-- Without a season to show, it asks for the episodes at once. -->
    <Island
      v-if="media.mediaType === 'show'"
      :of="ShowOverview"
      :wake="show?.openSeason ? 'touch' : 'load'"
      :media="media"
      :key-credits="keyCredits"
      :genres="genres"
      :companies="companies"
      :alt-titles="altTitles"
      :talk="talk"
      :show="show"
      :tracking="tracking"
    />
    <template v-else>
      <MediaHeader :media="media" page="overview">
        <Island
          :of="TitleTracker"
          :media="media"
          :tracking="tracking"
          :page-path="mediaPagePath(media.slug, 'overview')"
        />
      </MediaHeader>

      <div class="container pt-6 sm:pt-8">
        <div class="grid gap-10" :class="{ 'lg:(grid-cols-2 gap-x-16)': talk }">
          <TitleDetails
            :media="media"
            :key-credits="keyCredits"
            :genres="genres"
            :companies="companies"
            :alt-titles="altTitles"
            :episodes="null"
          />
          <Island
            v-if="talk"
            :of="FilmTalk"
            :talk="talk"
            :film="{ slug: media.slug, title: media.title, posterPath: media.posterPath }"
          />
        </div>
      </div>
    </template>

    <PostFilms v-if="talk?.otherFilms.length" class="container pt-10" :talk="talk" />
  </main>
</template>
