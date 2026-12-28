<script setup lang="ts">
import type { ListedPost } from "@/read-models/voice-page";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import ShowAll from "@/components/ui/ShowAll.vue";
import EpisodeRow from "@/components/voices/EpisodeRow.vue";

/** The episodes of a show that someone came to as a guest. */
defineProps<{
  voice: { slug: string; name: string };
  episodes: ListedPost[];
}>();

// The filmography is what the page is about, so it stays near the top.
const PREVIEW = 2;
</script>

<template>
  <section class="flex flex-col gap-4 font-mono" data-folded>
    <SectionTitle>on {{ voice.name }} · {{ episodes.length }}</SectionTitle>

    <ul class="flex flex-col divide-y divide-border border-y border-border">
      <li
        v-for="(episode, index) in episodes"
        :key="episode.id"
        :data-rest="index < PREVIEW ? null : ''"
      >
        <EpisodeRow :voice-slug="voice.slug" :post="episode" />
      </li>
    </ul>

    <ShowAll v-if="episodes.length > PREVIEW" :count="episodes.length" />
  </section>
</template>
