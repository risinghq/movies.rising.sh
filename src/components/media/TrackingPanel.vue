<script setup lang="ts">
import { computed } from "vue";
import type { LibraryStatus } from "@/shared/library-status";
import type { EpisodeRef } from "@/shared/tracking";
import { trackingPanelView, type PanelEvent } from "@/shared/tracking-panel";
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

function send(event: PanelEvent) {
  if (event.type === "setStatus") emit("setStatus", event.status);
  else if (event.type === "log") emit("log");
  else emit("remove");
}

const view = computed(() => trackingPanelView(props));
const tracked = computed(() => props.status !== null);
const quietActions = computed<QuietAction[]>(() =>
  view.value.actions.map(({ label, event, confirm }) => ({
    label,
    confirm,
    run: () => send(event),
  })),
);
</script>

<template>
  <section
    aria-label="your tracking"
    class="flex flex-col gap-3.5 rounded-lg border border-border bg-bg-subtle p-4 font-mono"
  >
    <p v-if="view.stateLine" class="text-sm font-semibold text-fg" aria-live="polite">
      {{ view.stateLine }}
    </p>

    <button
      v-if="view.primaryLabel"
      type="button"
      class="h-11 sm:h-10 rounded-md bg-fg text-bg text-sm font-semibold transition-[background-color,transform] duration-150 hover:bg-fg/90 active:scale-98 disabled:opacity-60 focus-ring"
      :disabled="busy"
      @click="emit('log')"
    >
      {{ view.primaryLabel }}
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
      v-if="view.showRating"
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
