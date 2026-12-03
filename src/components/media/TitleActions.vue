<script setup lang="ts">
import { computed } from "vue";
import type { LibraryStatus } from "@/shared/library-status";
import type { EpisodeRef } from "@/shared/tracking";
import { trackingPanelView, type PanelEvent } from "@/shared/tracking-panel";
import QuietActions, { type QuietAction } from "./QuietActions.vue";
import RatingInput from "./RatingInput.vue";

// The viewer's relationship with a title, in one place under its overview:
// where they are with it, the one next step, and quiet text actions after
// that. The default slot holds the favorite button, which sits on the step row.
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
  <section aria-label="you and this title" class="flex flex-col gap-2.5 font-mono">
    <p v-if="view.stateLine" class="text-sm text-fg" aria-live="polite">
      {{ view.stateLine }}
    </p>

    <div class="flex flex-wrap items-center gap-x-2 gap-y-3">
      <button
        v-if="view.primaryLabel"
        type="button"
        class="title-button border-transparent bg-fg text-bg font-semibold transition-[background-color,transform] hover:bg-fg/90 active:scale-97"
        :disabled="busy"
        @click="emit('log')"
      >
        {{ view.primaryLabel }}
      </button>
      <button
        v-if="!tracked"
        type="button"
        class="title-button"
        :disabled="busy"
        @click="emit('setStatus', 'planned')"
      >
        want to watch
      </button>
      <slot />
      <RatingInput
        v-if="view.showRating"
        class="sm:ml-2"
        :value="score"
        :max="scoreMax"
        :disabled="busy"
        @change="emit('rate', $event)"
      />
    </div>

    <QuietActions v-if="tracked" class="text-xs" :actions="quietActions" :busy="busy" />
  </section>
</template>
