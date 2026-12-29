<script setup lang="ts">
import CardAction from "@/components/media/CardAction.vue";
import StatusMark from "@/components/media/StatusMark.vue";
import { useResultAction } from "@/composables/useResultAction";
import type { LibraryStatus } from "@/shared/library-status";
import type { MediaRef } from "@/shared/tracking";

/** The one action of a card: a film is watched, a show is added. */
const props = defineProps<{
  title: string;
  mediaType: "movie" | "show";
  media: MediaRef;
  status?: LibraryStatus | null;
}>();

const { saving, current, action, act } = useResultAction({
  media: props.media,
  mediaType: props.mediaType,
  status: props.status ?? null,
});
</script>

<template>
  <StatusMark v-if="current" :status="current" />
  <CardAction
    v-else
    :icon="action.icon"
    :label="`${action.label}: ${title}`"
    :busy="saving"
    @click="act"
  />
</template>
