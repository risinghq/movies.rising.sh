<script setup lang="ts">
import CardAction from "@/components/media/CardAction.vue";
import TrackedMark from "@/components/media/TrackedMark.vue";
import { useResultAction } from "@/composables/useResultAction";
import type { MediaRef } from "@/shared/tracking";

/** The one action of a card: a film is watched, a show is added. */
const props = defineProps<{
  title: string;
  mediaType: "movie" | "show";
  media: MediaRef;
  tracked?: boolean;
}>();

const { state, doneLabel, action, act } = useResultAction({
  media: props.media,
  mediaType: props.mediaType,
  tracked: props.tracked,
});
</script>

<template>
  <TrackedMark v-if="state === 'done'" :label="doneLabel" />
  <CardAction
    v-else
    :icon="action.icon"
    :label="`${action.label}: ${title}`"
    :busy="state === 'saving'"
    @click="act"
  />
</template>
