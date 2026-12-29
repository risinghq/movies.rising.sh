<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import type { LibraryStatus } from "@/shared/library-status";
import type { EpisodeRef } from "@/shared/tracking";
import { trackingPanelView, type PanelEvent } from "@/shared/tracking-panel";
import QuietActions, { type QuietAction } from "./QuietActions.vue";
import RatingInput from "./RatingInput.vue";
import TitleNote from "./TitleNote.vue";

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
  lastWatchedOn: string | null;
  score: number | null;
  scoreMax: number;
  note: string | null;
  saveNote: (note: string) => Promise<boolean>;
  busy: boolean;
}>();

const emit = defineEmits<{
  log: [];
  setStatus: [status: LibraryStatus];
  rate: [value: number];
  remove: [];
}>();

const panel = ref<HTMLElement | null>(null);
const isWriting = ref(false);

/** The action that opened the box takes the focus back. */
async function closeNote() {
  isWriting.value = false;
  await nextTick();
  panel.value?.querySelector<HTMLElement>("[data-action$=note]")?.focus();
}

function send(event: PanelEvent) {
  if (event.type === "setStatus") emit("setStatus", event.status);
  else if (event.type === "log") emit("log");
  else if (event.type === "writeNote") isWriting.value = true;
  else emit("remove");
}

const view = computed(() => trackingPanelView({ ...props, hasNote: props.note !== null }));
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
  <section ref="panel" aria-label="you and this title" class="flex flex-col gap-2.5 font-mono">
    <p v-if="view.stateLine" class="text-sm text-fg" aria-live="polite">
      {{ view.stateLine }}
    </p>

    <div class="flex flex-wrap items-center gap-x-2 gap-y-3">
      <Button
        v-if="view.primaryLabel"
        variant="primary"
        focusable-when-disabled
        :disabled="busy"
        @click="emit('log')"
      >
        {{ view.primaryLabel }}
      </Button>
      <Button
        v-if="!tracked"
        focusable-when-disabled
        :disabled="busy"
        @click="emit('setStatus', 'planned')"
      >
        want to watch
      </Button>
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

    <TitleNote v-if="isWriting" :note="note" :save="saveNote" @close="closeNote" />
    <p
      v-else-if="note"
      class="max-w-prose whitespace-pre-line text-sm text-fg-muted [overflow-wrap:anywhere]"
    >
      {{ note }}
    </p>

    <QuietActions
      v-if="tracked && !isWriting"
      class="text-xs"
      :actions="quietActions"
      :busy="busy"
    />
  </section>
</template>
