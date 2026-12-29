<script setup lang="ts">
import { computed, ref } from "vue";
import CardAction from "@/components/media/CardAction.vue";
import MediaCard from "@/components/media/MediaCard.vue";
import StatusMark from "@/components/media/StatusMark.vue";
import { notify } from "@/composables/notify";
import { reportTrackingError } from "@/composables/trackingError";
import { logWatch, undoWatch } from "@/composables/useMediaActions";

const props = defineProps<{
  mediaId: string;
  title: string;
  slug: string;
  mediaType: "movie" | "show";
  posterPath?: string | null;
  releaseDate?: string | null;
  voteAverage?: number | null;
  watchedEpisodeCount: number;
  airedEpisodeCount: number | null;
}>();

const count = ref(props.watchedEpisodeCount);
const saving = ref(false);
const completed = ref(false);

const progress = computed(() => {
  if (props.mediaType !== "show") return null;
  return props.airedEpisodeCount !== null
    ? `${count.value} / ${props.airedEpisodeCount}`
    : `${count.value} ep`;
});

const atEnd = computed(
  () => props.airedEpisodeCount !== null && count.value >= props.airedEpisodeCount,
);

async function bump() {
  if (saving.value) return;
  saving.value = true;
  move(1);
  const result = await logWatch(props.mediaId);
  saving.value = false;
  if (!result.ok) {
    move(-1);
    reportTrackingError(result.error);
    return;
  }

  const { watchId } = result;
  void notify("success", `${props.title}: ${progress.value ?? "watched"}`, {
    action: watchId ? { label: "undo", onAction: () => takeBack(watchId) } : undefined,
  });
}

async function takeBack(watchId: string) {
  const result = await undoWatch(props.mediaId, watchId);
  if (result.ok) move(-1);
  else reportTrackingError(result.error);
}

function move(plays: 1 | -1) {
  if (props.mediaType === "show") count.value += plays;
  else completed.value = plays === 1;
}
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
    <!-- A counter already says that this is a show. -->
    <template v-if="progress" #meta>
      <span class="tabular-nums">{{ progress }}</span>
    </template>

    <template #action>
      <StatusMark v-if="completed" status="completed" />
      <CardAction
        v-else
        :icon="mediaType === 'show' ? 'i-lucide:plus' : 'i-lucide:eye'"
        :label="`${mediaType === 'show' ? 'log next episode' : 'mark watched'}: ${title}`"
        :busy="saving"
        :disabled="mediaType === 'show' && atEnd"
        @click="bump"
      />
    </template>
  </MediaCard>
</template>
