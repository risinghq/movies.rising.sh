<script setup lang="ts">
import type { Props } from "./index.server";
import FilmSeries from "@/components/media/FilmSeries.vue";
import TitleDetails from "@/components/media/TitleDetails.vue";
import TitlePage from "@/components/media/TitlePage.vue";
import PostFilms from "@/components/voices/PostFilms.vue";
import FilmTalk from "@/islands/FilmTalk.vue";
import ShowEpisodes from "@/islands/ShowEpisodes.vue";
import WhereToWatch from "@/islands/WhereToWatch.vue";
import { Island } from "@/pages-runtime/Island";
import { episodeSummary } from "@/shared/format-media";
import { trackedMedia } from "@/shared/media-page";

defineProps<Props>();
</script>

<template>
  <TitlePage :media="media" :tracking="tracking" page="overview">
    <div class="container flex flex-col gap-10 pt-6 sm:pt-8">
      <div class="grid gap-10" :class="{ 'lg:(grid-cols-2 gap-x-16)': talk }">
        <div class="flex min-w-0 flex-col gap-10">
          <TitleDetails
            :media="media"
            :key-credits="keyCredits"
            :genres="genres"
            :companies="companies"
            :alt-titles="altTitles"
            :episodes="episodeSummary(media.seasonCount, media.episodeCount)"
            :next-airing="nextAiring"
          />
          <Island
            :of="WhereToWatch"
            wake="call"
            :media-type="media.mediaType"
            :tmdb-id="media.tmdbId"
          />
        </div>
        <Island
          v-if="talk"
          :of="FilmTalk"
          :talk="talk"
          :film="{ slug: media.slug, title: media.title, posterPath: media.posterPath }"
        />
      </div>

      <FilmSeries v-if="series" :series="series" />

      <!-- Without a season to show, it asks for the episodes at once. -->
      <Island
        v-if="media.mediaType === 'show'"
        :of="ShowEpisodes"
        :wake="show?.openSeason ? 'touch' : 'load'"
        group="title"
        :media="trackedMedia(media)"
        :episodes-error="media.episodesError"
        :show="show"
        :tracking="tracking"
      />

      <PostFilms v-if="talk?.otherFilms.length" :talk="talk" />
    </div>
  </TitlePage>
</template>
