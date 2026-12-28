<script setup lang="ts">
import { ref } from "vue";
import type { QuoteSequence } from "@/composables/useQuoteSequence";
import PlayButton from "./PlayButton.vue";
import QuoteSegments from "./QuoteSegments.vue";
import QuoteStep from "./QuoteStep.vue";

/** Plays a film's quotes and moves between them, in one row. */
defineProps<{
  sequence: QuoteSequence;
  filmTitle: string;
  /** The film to offer once the last quote ends. */
  nextFilm?: string;
  variant?: "primary";
}>();
const emit = defineEmits<{ toggle: []; next: [] }>();

const playButton = ref<InstanceType<typeof PlayButton> | null>(null);

defineExpose({ focus: () => playButton.value?.focus() });
</script>

<template>
  <div class="flex items-center gap-1 font-mono">
    <PlayButton
      ref="playButton"
      :sequence="sequence"
      :film-title="filmTitle"
      :variant="variant"
      class="min-w-24"
      @click="emit('toggle')"
    />

    <div class="flex min-w-0 flex-1 items-center px-3 text-xs">
      <button
        v-if="sequence.isDone && nextFilm"
        type="button"
        class="accent-link min-h-11 min-w-0 truncate sm:min-h-8.5"
        @click="emit('next')"
      >
        next: {{ nextFilm }}
      </button>
      <QuoteSegments v-else-if="sequence.state !== 'failed'" :sequence="sequence" />
      <p role="status" class="text-fg-muted">
        {{ sequence.state === "failed" ? "the clip did not load" : "" }}
      </p>
    </div>

    <template v-if="sequence.count > 1">
      <QuoteStep :sequence="sequence" to="previous" />
      <QuoteStep :sequence="sequence" to="next" />
      <span class="sr-only">{{ sequence.index + 1 }} of {{ sequence.count }}</span>
    </template>
  </div>
</template>
