<script setup lang="ts">
import TrackButton from "@/islands/TrackButton.vue";
import MediaCard from "./MediaCard.vue";
import type { MediaRef } from "@/shared/tracking";

defineProps<{
  title: string;
  mediaType: "movie" | "show";
  posterPath?: string | null;
  releaseDate?: string | null;
  voteAverage?: number | null;
  slug?: string | null;
  media: MediaRef;
  tracked?: boolean;
}>();
</script>

<template>
  <MediaCard
    :title="title"
    :media-type="mediaType"
    :poster-path="posterPath"
    :release-date="releaseDate"
    :vote-average="voteAverage"
    :slug="slug"
  >
    <template #action>
      <TrackButton :title="title" :media-type="mediaType" :media="media" :tracked="tracked" />
    </template>
  </MediaCard>
</template>
