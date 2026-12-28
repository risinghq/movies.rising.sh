<script setup lang="ts">
import { ref } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import { useQuoteSequence } from "@/composables/useQuoteSequence";
import { postUrlAt, timestampText } from "@/shared/voices";
import ListeningRoom from "./ListeningRoom.vue";
import PlayButton from "./PlayButton.vue";
import QuoteSegments from "./QuoteSegments.vue";
import QuoteStep from "./QuoteStep.vue";
import SpokenQuote from "./SpokenQuote.vue";

const props = defineProps<{
  /** At least one, in the order they play. */
  quotes: readonly HeardQuote[];
  film: { title: string; posterPath: string | null };
  /** The post on its own site. With it, a quote links to its moment there. */
  postUrl?: string;
  language: string;
  /** The film to offer once the last quote ends. */
  nextFilm?: string;
  /** Primary where playing is what the page is for. */
  variant?: "primary";
}>();
const emit = defineEmits<{ next: [] }>();
defineSlots<{
  /** A quote that is not playing. Without it, the whole quote shows. */
  rest?: (slot: { quote: HeardQuote }) => unknown;
}>();

const PHONE = "(width < 48rem)";

const sequence = useQuoteSequence(() => props.quotes);
const stage = ref<HTMLElement | null>(null);
const playButton = ref<InstanceType<typeof PlayButton> | null>(null);
const isRoomOpen = ref(false);

function toggle() {
  if (!sequence.isPlaying) isRoomOpen.value = matchMedia(PHONE).matches;
  sequence.toggle();
}

function closeRoom() {
  isRoomOpen.value = false;
  sequence.stop();
}

/** Brings the stage into view and starts it, from a click elsewhere on the page. */
function play() {
  const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
  stage.value?.scrollIntoView({ block: "center", behavior: isStill ? "auto" : "smooth" });
  playButton.value?.focus();
  if (!sequence.isPlaying) toggle();
}

defineExpose({ play });
</script>

<template>
  <div ref="stage" class="flex max-w-[42rem] flex-col gap-4">
    <SpokenQuote :sequence="sequence" :quotes="quotes" :language="language">
      <template v-if="$slots.rest" #rest="{ quote }">
        <slot name="rest" :quote="quote" />
      </template>
    </SpokenQuote>

    <div class="flex items-center gap-1 font-mono">
      <PlayButton
        ref="playButton"
        :sequence="sequence"
        :film-title="film.title"
        :variant="variant"
        class="min-w-24"
        @click="toggle"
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

    <a
      v-if="postUrl && sequence.current.startsAtSeconds !== null"
      :href="postUrlAt(postUrl, sequence.current.startsAtSeconds)"
      class="inline-flex min-h-11 items-center self-start rounded font-mono text-xs quiet-link sm:min-h-6"
    >
      in the episode at {{ timestampText(sequence.current.startsAtSeconds) }}
    </a>

    <ListeningRoom
      v-if="isRoomOpen"
      :sequence="sequence"
      :quotes="quotes"
      :film="film"
      :language="language"
      :next-film="nextFilm"
      @close="closeRoom"
      @next="emit('next')"
    />
  </div>
</template>
