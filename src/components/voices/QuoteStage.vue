<script setup lang="ts">
import { ref } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import { useQuoteSequence } from "@/composables/useQuoteSequence";
import { postUrlAt, timestampText } from "@/shared/voices";
import ListeningRoom from "./ListeningRoom.vue";
import QuoteControls from "./QuoteControls.vue";
import QuoteSegments from "./QuoteSegments.vue";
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
}>();
const emit = defineEmits<{ next: [] }>();
defineSlots<{
  /** A quote that is not playing. Without it, the whole quote shows. */
  rest?: (slot: { quote: HeardQuote }) => unknown;
}>();

const PHONE = "(width < 48rem)";

const sequence = useQuoteSequence(() => props.quotes);
const stage = ref<HTMLElement | null>(null);
const controls = ref<InstanceType<typeof QuoteControls> | null>(null);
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
  controls.value?.focus();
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
    <QuoteSegments :sequence="sequence" />

    <div
      class="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-fg-muted md:flex-nowrap md:whitespace-nowrap"
    >
      <QuoteControls
        ref="controls"
        :sequence="sequence"
        :film-title="film.title"
        @toggle="toggle"
      />
      <span v-if="sequence.count > 1" class="sr-only">
        {{ sequence.index + 1 }} of {{ sequence.count }}
      </span>
      <a
        v-if="postUrl && sequence.current.startsAtSeconds !== null"
        :href="postUrlAt(postUrl, sequence.current.startsAtSeconds)"
        class="inline-flex min-h-11 items-center rounded transition-colors hover:text-accent focus-ring"
      >
        in the episode at {{ timestampText(sequence.current.startsAtSeconds) }}
      </a>
      <button
        v-if="sequence.isDone && nextFilm"
        type="button"
        class="inline-flex min-h-11 min-w-0 items-center rounded text-fg transition-colors hover:text-accent focus-ring"
        @click="emit('next')"
      >
        <span class="truncate">next: {{ nextFilm }}</span>
      </button>
      <p role="status">{{ sequence.state === "failed" ? "the clip did not load" : "" }}</p>
    </div>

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
