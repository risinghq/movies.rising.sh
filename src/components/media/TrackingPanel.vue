<script setup lang="ts">
import { computed } from "vue";
import type { LibraryStatus } from "@/shared/library-status";
import type { EpisodeRef } from "@/shared/tracking";
import QuietActions, { type QuietAction } from "./QuietActions.vue";
import RatingInput from "./RatingInput.vue";

// The panel says where the viewer is with a title and offers the next step.
// Everything else is a quiet text action under the hairline.
const props = defineProps<{
  isShow: boolean;
  status: LibraryStatus | null;
  watchedCount: number;
  episodeTotal: number | null;
  nextEpisode: EpisodeRef | null;
  canLogEpisode: boolean;
  moviePlays: number;
  lastWatchedAt: number | null;
  score: number | null;
  scoreMax: number;
  busy: boolean;
}>();

const emit = defineEmits<{
  log: [];
  setStatus: [status: LibraryStatus];
  rate: [value: number];
  remove: [];
}>();

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const yearDayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function dayText(at: number): string {
  const sameYear = new Date(at).getFullYear() === new Date().getFullYear();
  return (sameYear ? dayFormat : yearDayFormat).format(at).toLowerCase();
}

const shelved = computed(() => props.status === "paused" || props.status === "dropped");
const tracked = computed(() => props.status !== null);
const progressText = computed(() =>
  props.episodeTotal === null
    ? `${props.watchedCount} watched`
    : `${props.watchedCount} / ${props.episodeTotal}`,
);
const episodeText = (e: EpisodeRef) => `s${e.seasonNumber} e${e.episodeNumber}`;

function movieWatchedText(): string {
  const plays = props.moviePlays;
  const times = plays === 1 ? "watched" : plays === 2 ? "watched twice" : `watched ${plays} times`;
  if (props.lastWatchedAt === null) return times;
  const day = dayText(props.lastWatchedAt);
  return plays === 1 ? `${times} · ${day}` : `${times} · last ${day}`;
}

function showStateText(): string {
  if (props.status === "completed" && !props.canLogEpisode) {
    return props.episodeTotal === null ? "watched all" : `watched all ${props.episodeTotal}`;
  }
  if (props.watchedCount === 0) return "want to watch";
  const next = props.nextEpisode ? ` · next ${episodeText(props.nextEpisode)}` : "";
  return `${progressText.value}${next}`;
}

// No state line before the title is in the library: there is nothing to report.
const stateLine = computed(() => {
  if (!tracked.value) return null;
  if (shelved.value) {
    const progress = props.isShow && props.watchedCount > 0 ? ` · ${progressText.value}` : "";
    return `${props.status}${progress}`;
  }
  if (props.isShow) return showStateText();
  return props.moviePlays > 0 ? movieWatchedText() : "want to watch";
});

const primaryLabel = computed(() => {
  if (props.isShow) {
    if (!props.canLogEpisode) return null;
    return props.nextEpisode ? `watched ${episodeText(props.nextEpisode)}` : "watched an episode";
  }
  return props.moviePlays > 0 && !shelved.value ? null : "i watched it";
});

const showRating = computed(
  () => tracked.value && (props.watchedCount > 0 || props.moviePlays > 0 || props.score !== null),
);

// Remove wipes watches and "watched all" logs many episodes at once, so both
// confirm; every other action is one tap.
function removeQuestion(): string {
  if (props.isShow && props.watchedCount > 0) {
    const episodes = props.watchedCount === 1 ? "episode" : "episodes";
    return `remove it and ${props.watchedCount} watched ${episodes}?`;
  }
  if (!props.isShow && props.moviePlays > 0) {
    return props.moviePlays === 1
      ? "remove it and its watch?"
      : `remove it and ${props.moviePlays} watches?`;
  }
  return "remove it from your library?";
}

function watchedAllAction(): QuietAction {
  const run = () => emit("setStatus", "completed");
  const remaining = props.episodeTotal === null ? null : props.episodeTotal - props.watchedCount;
  if (remaining !== null && remaining <= 1) return { label: "watched all", run };
  const question =
    remaining === null ? "mark every episode watched?" : `mark the other ${remaining} watched?`;
  return { label: "watched all", run, confirm: { question, yes: "yes, all", danger: false } };
}

const quietActions = computed<QuietAction[]>(() => {
  if (!tracked.value) return [];
  const actions: QuietAction[] = [];
  if (shelved.value) {
    const resumed = props.watchedCount > 0 ? "watching" : "planned";
    actions.push({ label: "resume", run: () => emit("setStatus", resumed) });
  } else if (props.isShow) {
    if (props.watchedCount > 0 && props.canLogEpisode) {
      actions.push({ label: "pause", run: () => emit("setStatus", "paused") });
      actions.push({ label: "drop", run: () => emit("setStatus", "dropped") });
    }
    if (props.canLogEpisode) actions.push(watchedAllAction());
  } else if (props.moviePlays > 0) {
    actions.push({ label: "watched again", run: () => emit("log") });
  }
  actions.push({
    label: "remove",
    run: () => emit("remove"),
    confirm: { question: removeQuestion(), yes: "yes, remove", danger: true },
  });
  return actions;
});
</script>

<template>
  <section
    aria-label="your tracking"
    class="flex flex-col gap-3.5 rounded-lg border border-border bg-bg-subtle p-4 font-mono"
  >
    <p v-if="stateLine" class="text-sm font-semibold text-fg" aria-live="polite">
      {{ stateLine }}
    </p>

    <button
      v-if="primaryLabel"
      type="button"
      class="h-11 sm:h-10 rounded-md bg-fg text-bg text-sm font-semibold transition-[background-color,transform] duration-150 hover:bg-fg/90 active:scale-98 disabled:opacity-60 focus-ring"
      :disabled="busy"
      @click="emit('log')"
    >
      {{ primaryLabel }}
    </button>
    <button
      v-if="!tracked"
      type="button"
      class="self-center min-h-11 sm:min-h-9 px-2 text-sm text-accent transition-colors hover:text-fg disabled:opacity-60 focus-ring"
      :disabled="busy"
      @click="emit('setStatus', 'planned')"
    >
      want to watch
    </button>

    <RatingInput
      v-if="showRating"
      :value="score"
      :max="scoreMax"
      :disabled="busy"
      @change="emit('rate', $event)"
    />

    <QuietActions
      v-if="tracked"
      class="border-t border-border pt-3 text-xs"
      :actions="quietActions"
      :busy="busy"
    />
  </section>
</template>
