<script setup lang="ts">
import { ref } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import { useQuoteSequence } from "@/composables/useQuoteSequence";
import { postUrlAt, timestampText } from "@/shared/voices";
import ListeningRoom from "./ListeningRoom.vue";
import QuoteControls from "./QuoteControls.vue";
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
    <template v-if="$slots.rest">
      <SpokenQuote :sequence="sequence" :quotes="quotes" :language="language">
        <template #rest="{ quote }">
          <slot name="rest" :quote="quote" />
        </template>
      </SpokenQuote>
      <QuoteControls
        ref="controls"
        :sequence="sequence"
        :film-title="film.title"
        :next-film="nextFilm"
        :variant="variant"
        @toggle="toggle"
        @next="emit('next')"
      />
    </template>

    <!-- Whole quotes differ in length. With the controls above them, each takes only
         its own height and the controls still keep their place. -->
    <SpokenQuote v-else :sequence="sequence" :quotes="[sequence.current]" :language="language">
      <template #controls>
        <QuoteControls
          ref="controls"
          :sequence="sequence"
          :film-title="film.title"
          :next-film="nextFilm"
          :variant="variant"
          @toggle="toggle"
          @next="emit('next')"
        />
      </template>
    </SpokenQuote>

    <a
      v-if="postUrl && sequence.current.startsAtSeconds !== null"
      :href="postUrlAt(postUrl, sequence.current.startsAtSeconds)"
      class="inline-flex min-h-11 items-center self-start rounded font-mono text-xs quiet-link sm:min-h-6"
    >
      hear the rest from {{ timestampText(sequence.current.startsAtSeconds) }}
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
