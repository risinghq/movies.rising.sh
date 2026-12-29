<script setup lang="ts">
import { reactive } from "vue";
import FavoriteButton from "@/islands/FavoriteButton.vue";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import type { TitleTracker } from "@/composables/useTitleTracker";
import { loginHref } from "@/shared/next-path";
import TitleActions from "./TitleActions.vue";

const props = defineProps<{
  tracker: TitleTracker;
  mediaId: string;
  /** Where a guest comes back to after signing in. */
  pagePath: string;
}>();

// Reads the tracker's refs as plain values in the template.
const title = reactive(props.tracker);
</script>

<template>
  <ButtonLink v-if="title.isGuest" :href="loginHref(pagePath)">sign in to track</ButtonLink>
  <!-- Setting status, rating, or watch progress registers the title in the library. -->
  <TitleActions
    v-else
    :is-show="title.isShow"
    :status="title.status"
    :watched-count="title.watchedCount"
    :episode-total="title.airedCount"
    :next-episode="title.nextEpisode"
    :can-log-episode="title.canLogEpisode"
    :movie-plays="title.movieTally.plays"
    :last-watched-on="title.movieTally.lastWatchedOn"
    :note="title.note"
    :save-note="title.saveNote"
    :score="title.score"
    :score-max="title.scoreMax"
    :busy="title.busy"
    @log="title.log"
    @set-status="title.setStatus"
    @rate="title.rate"
    @remove="title.remove"
  >
    <FavoriteButton :target="{ type: 'media', mediaId }" :initial="title.isFavorited" logged-in />
  </TitleActions>
</template>
