<script setup lang="ts">
import type { Props } from "./index.server";
import GuestHome from "@/components/home/GuestHome.vue";
import ImportInvite from "@/components/import/ImportInvite.vue";
import ContinueCard from "@/components/media/ContinueCard.vue";
import LibraryBrowser from "@/components/media/LibraryBrowser.vue";
import MediaCollection from "@/components/media/MediaCollection.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";

defineProps<Props>();
</script>

<template>
  <GuestHome v-if="guest" :opinions="guest.opinions" :voices="guest.voices" />

  <main v-else class="container flex flex-1 flex-col gap-10 pt-4 pb-10 sm:pt-8 sm:pb-16">
    <section v-if="rotation.length" class="flex flex-col gap-4">
      <SectionTitle>continue watching</SectionTitle>
      <MediaCollection layout="grid">
        <ContinueCard
          v-for="item in rotation"
          :key="item.id"
          :media-id="item.media.id"
          :title="item.media.title"
          :slug="item.media.slug"
          :media-type="item.media.mediaType"
          :poster-path="item.media.posterPath"
          :release-date="item.media.releaseDate"
          :vote-average="item.media.voteAverage"
          :watched-episode-count="item.watchedEpisodeCount"
          :aired-episode-count="item.airedEpisodeCount"
        />
      </MediaCollection>
    </section>

    <ImportInvite v-if="entries.length === 0" />
    <LibraryBrowser v-else :entries="entries" :rating-system="ratingSystem" />
  </main>
</template>
