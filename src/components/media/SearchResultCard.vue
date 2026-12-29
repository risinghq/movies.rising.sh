<script setup lang="ts">
import TrackButton from "@/islands/TrackButton.vue";
import MediaCard from "./MediaCard.vue";
import type { LibraryStatus } from "@/shared/library-status";
import type { MediaRef } from "@/shared/tracking";

defineProps<{
  title: string;
  mediaType: "movie" | "show";
  posterPath?: string | null;
  releaseDate?: string | null;
  voteAverage?: number | null;
  slug?: string | null;
  media: MediaRef;
  status?: LibraryStatus | null;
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
      <TrackButton :title="title" :media-type="mediaType" :media="media" :status="status" />
    </template>
  </MediaCard>
</template>
