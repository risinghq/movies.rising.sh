<script setup lang="ts">
import type { Props } from "./index.server";
import GuestHome from "@/components/home/GuestHome.vue";
import ComingUpList from "@/components/home/ComingUpList.vue";
import ImportInvite from "@/components/import/ImportInvite.vue";
import ContinueCard from "@/islands/ContinueCard.vue";
import LibraryBrowser from "@/islands/LibraryBrowser.vue";
import MediaCollection from "@/components/media/MediaCollection.vue";
import { Island } from "@/pages-runtime/Island";
import SectionTitle from "@/components/ui/SectionTitle.vue";

defineProps<Props>();
</script>

<template>
  <GuestHome v-if="guest" :opinions="guest.opinions" :voices="guest.voices" />

  <main v-else class="page-shell">
    <section v-if="rotation.length" class="flex flex-col gap-4">
      <SectionTitle>continue watching</SectionTitle>
      <MediaCollection layout="grid">
        <Island
          :of="ContinueCard"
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

    <section v-if="comingUp.length" class="flex flex-col gap-4">
      <SectionTitle>coming up</SectionTitle>
      <ComingUpList :items="comingUp" />
    </section>

    <ImportInvite v-if="entries.length === 0" />
    <Island
      v-else
      :of="LibraryBrowser"
      wake="load"
      :entries="entries"
      :genres="genres"
      :view="view"
      :rating-system="ratingSystem"
    />
  </main>
</template>
