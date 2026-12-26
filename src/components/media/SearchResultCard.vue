<script setup lang="ts">
import { watch } from "vue";
import CardAction from "./CardAction.vue";
import MediaCard from "./MediaCard.vue";
import { useResultAction } from "@/composables/useResultAction";
import type { MediaRef } from "@/shared/tracking";

const props = defineProps<{
  title: string;
  mediaType: "movie" | "show";
  posterPath?: string | null;
  releaseDate?: string | null;
  voteAverage?: number | null;
  slug?: string | null;
  media: MediaRef;
  tracked?: boolean;
  trackedLabel?: string;
}>();

const emit = defineEmits<{ trackedChange: [tracked: boolean] }>();

const { state, doneLabel, action, act } = useResultAction({
  media: props.media,
  mediaType: props.mediaType,
  tracked: props.tracked,
  trackedLabel: props.trackedLabel,
});

watch(state, (next) => {
  if (next !== "saving") emit("trackedChange", next === "done");
});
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
      <span
        v-if="state === 'done'"
        class="inline-flex items-center gap-1 text-[0.65rem] text-fg-muted"
      >
        <span class="i-lucide:check size-3 flex-none text-accent" aria-hidden="true" />
        {{ doneLabel }}
      </span>
      <CardAction
        v-else
        :icon="action.icon"
        :label="`${action.label}: ${title}`"
        :busy="state === 'saving'"
        @click="act"
      />
    </template>
    <template #note><slot name="note" /></template>
  </MediaCard>
</template>
