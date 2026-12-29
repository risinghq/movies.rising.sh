<script setup lang="ts">
import { computed } from "vue";
import MediaCard from "./MediaCard.vue";
import MediaRowLink from "./MediaRowLink.vue";
import StatusMark from "./StatusMark.vue";
import type { MediaLayout } from "@/shared/view-choices";
import { yearOf } from "@/shared/format-media";
import { LIBRARY_STATUSES, statusLabel, type LibraryStatus } from "@/shared/library-status";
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

const { entry, saving, displayStatus, displayScore, scoreMax, setStatus } = useTracking({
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
const year = computed(() => yearOf(props.releaseDate));

/** How far a show is. One seen to the end has nothing left to count. */
const progress = computed(() => {
  if (props.mediaType !== "show" || status.value === "completed") return null;
  const c = entry.value?.watchedEpisodeCount ?? 0;
  if (props.episodeTotal !== null) return `${c}/${props.episodeTotal}`;
  return c > 0 ? `${c} ep` : null;
});

const scoreTitle = computed(() => `your rating: ${displayScore.value} out of ${scoreMax}`);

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
      <StatusMark :status="status" />
      <span v-if="progress" class="tabular-nums">{{ progress }}</span>
      <span v-else-if="year">{{ year }}</span>
    </template>

    <template v-if="displayScore !== null" #action>
      <span class="score" role="img" :aria-label="scoreTitle" :title="scoreTitle">
        {{ displayScore }}
      </span>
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
    </MediaRowLink>

    <span
      v-if="displayScore !== null"
      class="score"
      role="img"
      :aria-label="scoreTitle"
      :title="scoreTitle"
    >
      {{ displayScore }}
    </span>
    <StatusMark :status="status" />

    <!-- A phone has no room for the title and this box. -->
    <select
      :value="status"
      :disabled="saving"
      class="field hidden shrink-0 cursor-pointer px-2 disabled:opacity-60 sm:block"
      :aria-label="`status of ${title}`"
      @change="onStatusChange"
    >
      <option v-for="s in LIBRARY_STATUSES" :key="s" :value="s">{{ statusLabel(s) }}</option>
    </select>
  </div>
</template>

<style scoped>
.score {
  flex: none;
  color: var(--fg);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}
</style>
