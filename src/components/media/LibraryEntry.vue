<script setup lang="ts">
import { computed } from "vue";
import CardAction from "./CardAction.vue";
import MediaCard from "./MediaCard.vue";
import MediaRowLink from "./MediaRowLink.vue";
import type { MediaLayout } from "@/shared/view-choices";
import { yearOf } from "@/shared/format-media";
import { LIBRARY_STATUSES, statusBg, type LibraryStatus } from "@/shared/library-status";
import type { RatingSystem } from "@/domain/rating";
import { useTracking, type EntryUpdate } from "@/composables/useTracking";

const props = defineProps<{
  layout: MediaLayout;
  id: string;
  mediaId: string;
  title: string;
  mediaType: "movie" | "show";
  posterPath?: string | null;
  releaseDate?: string | null;
  voteAverage?: number | null;
  slug?: string | null;
  status: LibraryStatus;
  filedStatus: LibraryStatus;
  score100?: number | null;
  watchedEpisodeCount: number;
  episodeTotal: number | null;
  ratingSystem: RatingSystem;
}>();

const emit = defineEmits<{
  update: [entry: EntryUpdate];
}>();

const { entry, saving, displayStatus, displayScore, scoreMax, canLogEpisode, setStatus, logWatch } =
  useTracking({
    mediaId: props.mediaId,
    mediaType: props.mediaType,
    episodeTotal: props.episodeTotal,
    ratingSystem: props.ratingSystem,
    initialEntry: {
      id: props.id,
      filedStatus: props.filedStatus,
      score100: props.score100 ?? null,
      watchedEpisodeCount: props.watchedEpisodeCount,
      updatedAt: Date.now(),
    },
    onUpdate: (next) =>
      emit("update", {
        id: props.id,
        filedStatus: next.filedStatus,
        status: displayStatus.value ?? props.status,
        score100: next.score100,
        watchedEpisodeCount: next.watchedEpisodeCount,
        updatedAt: next.updatedAt,
      }),
  });

const status = computed(() => displayStatus.value ?? props.status);
const statusDot = computed(() => statusBg(status.value));
const year = computed(() => yearOf(props.releaseDate));
const progress = computed(() => {
  if (props.mediaType !== "show") return null;
  const c = entry.value?.watchedEpisodeCount ?? 0;
  if (props.episodeTotal !== null) return `${c}/${props.episodeTotal}`;
  return c > 0 ? `${c} ep` : null;
});

const scoreText = computed(() =>
  displayScore.value === null ? null : `you ${displayScore.value}/${scoreMax}`,
);

const isShow = computed(() => props.mediaType === "show");
const logAvailable = computed(() => !isShow.value || canLogEpisode.value);
const logLabel = computed(() => (isShow.value ? "log next episode" : "mark watched"));
const logTitle = computed(() =>
  logAvailable.value ? logLabel.value : "every episode is already logged",
);
const logIcon = computed(() => (isShow.value ? "i-lucide:plus" : "i-lucide:eye"));

function logOnce() {
  if (!saving.value) logWatch();
}

async function onStatusChange(e: Event) {
  const target = e.target as HTMLSelectElement;
  const saved = await setStatus(target.value as LibraryStatus);
  if (!saved) target.value = status.value;
}
</script>

<template>
  <MediaCard
    v-if="layout === 'grid'"
    :title="title"
    :media-type="mediaType"
    :poster-path="posterPath"
    :release-date="releaseDate"
    :vote-average="voteAverage"
    :slug="slug"
  >
    <template #meta>
      <span class="inline-flex items-center gap-1.5 text-fg-muted">
        <span class="size-1.5 rounded-full" :class="statusDot" aria-hidden="true" />
        {{ status }}
      </span>
      <span v-if="progress" class="tabular-nums">{{ progress }}</span>
      <span v-else-if="year">{{ year }}</span>
      <span v-if="scoreText" title="your rating">{{ scoreText }}</span>
    </template>

    <template #action>
      <CardAction
        :icon="logIcon"
        :label="`${logTitle}: ${title}`"
        :busy="saving"
        :disabled="!logAvailable"
        @click="logOnce"
      />
    </template>
  </MediaCard>

  <div
    v-else
    class="flex items-center gap-3 rounded-lg pr-2 hover:bg-bg-elevated transition-colors"
  >
    <MediaRowLink
      :title="title"
      :media-type="mediaType"
      :poster-path="posterPath"
      :year="year"
      :slug="slug"
    >
      <span v-if="progress"> · {{ progress }}</span>
      <!-- A phone has no room for both the title and the status box. -->
      <span class="sm:hidden"> · {{ status }}</span>
    </MediaRowLink>

    <span v-if="scoreText" class="shrink-0 font-mono text-xs text-fg-muted" title="your rating">{{
      scoreText
    }}</span>

    <select
      :value="status"
      :disabled="saving"
      class="field hidden shrink-0 cursor-pointer px-2 disabled:opacity-60 sm:block"
      :aria-label="`status of ${title}`"
      @change="onStatusChange"
    >
      <option v-for="s in LIBRARY_STATUSES" :key="s" :value="s">{{ s }}</option>
    </select>

    <CardAction
      :icon="logIcon"
      :label="`${logTitle}: ${title}`"
      :busy="saving"
      :disabled="!logAvailable"
      @click="logOnce"
    />
  </div>
</template>
