<script setup lang="ts">
import { computed, ref } from "vue";
import CardAction from "./CardAction.vue";
import MediaCard from "./MediaCard.vue";
import { logWatch } from "@/composables/useMediaActions";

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
  if (props.mediaType === "show") count.value += 1;
  const result = await logWatch(props.mediaId);
  saving.value = false;
  if (!result.ok) {
    if (props.mediaType === "show") count.value -= 1;
    return;
  }
  if (props.mediaType === "movie") completed.value = true;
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
      <span v-if="completed" class="inline-flex items-center gap-1 text-[0.65rem] text-fg-muted">
        <span class="i-lucide:check size-3 flex-none text-accent" aria-hidden="true" />
        watched
      </span>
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
