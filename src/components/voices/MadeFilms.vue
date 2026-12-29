<script setup lang="ts">
import type { Props as VoicePage } from "../../../pages/voices/[slug]/index.server";
import PosterCard from "@/components/media/PosterCard.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import { yearOf } from "@/shared/format-media";

/** What the people of a show made themselves. */
defineProps<{ titles: VoicePage["made"] }>();
</script>

<template>
  <section class="flex flex-col gap-4">
    <SectionTitle>what they made</SectionTitle>

    <ul class="grid grid-cols-3 gap-x-4 gap-y-6 md:grid-cols-6">
      <li v-for="film in titles" :key="film.id">
        <PosterCard
          :slug="film.slug"
          :title="film.title"
          :poster-path="film.posterPath"
          :year="yearOf(film.releaseDate)"
          :seen="film.status === 'completed'"
        />
      </li>
    </ul>
  </section>
</template>
