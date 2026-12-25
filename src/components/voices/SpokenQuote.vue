<script setup lang="ts">
import { computed } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import type { QuoteSequence } from "@/composables/useQuoteSequence";
import { lastStarted, loudnessAt, phrasesOf } from "@/shared/spoken-words";
import QuoteAtRest from "./QuoteAtRest.vue";
import SpeakerFaces from "./SpeakerFaces.vue";
import SpeakerName from "./SpeakerName.vue";
import SpokenPhrase from "./SpokenPhrase.vue";

const props = defineProps<{
  sequence: QuoteSequence;
  quotes: readonly HeardQuote[];
  language: string;
}>();
defineSlots<{
  /** A quote that is not playing. Without it, the whole quote shows. */
  rest?: (slot: { quote: HeardQuote }) => unknown;
}>();

// A phrase takes a moment to arrive before its first word is said.
const PHRASE_LEAD_SECONDS = 0.1;

const quote = computed(() => props.sequence.current);
const phrases = computed(() => phrasesOf(quote.value.lines));
const phraseStarts = computed(() => phrases.value.map((phrase) => phrase.starts[0]));
const phraseIndex = computed(() =>
  Math.max(0, lastStarted(phraseStarts.value, props.sequence.seconds + PHRASE_LEAD_SECONDS)),
);
const phrase = computed(() => phrases.value[phraseIndex.value]);
const wordIndex = computed(() => lastStarted(phrase.value.starts, props.sequence.seconds));

const spokenLine = computed(() =>
  props.sequence.isSpoken ? quote.value.lines[phrase.value.line] : null,
);
const loudness = computed(() =>
  props.sequence.state === "playing"
    ? loudnessAt(quote.value.clip.loudness, props.sequence.seconds)
    : 0,
);
</script>

<template>
  <div class="flex flex-col gap-3">
    <SpeakerFaces :lines="quote.lines" :spoken-line="spokenLine" :loudness="loudness" />

    <div class="words">
      <!-- All of them hold the space, so the page keeps still from one to the next. -->
      <div
        v-for="resting in quotes"
        :key="resting.id"
        :class="{ invisible: spokenLine || resting.id !== quote.id }"
      >
        <slot name="rest" :quote="resting">
          <QuoteAtRest :quote="resting" :language="language" />
        </slot>
      </div>
      <div v-if="spokenLine" class="spoken">
        <SpeakerName :speaker="spokenLine.speaker" />
        <SpokenPhrase
          :key="`${quote.id}:${phraseIndex}`"
          :phrase="phrase"
          :word-index="wordIndex"
          :language="language"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.words {
  display: grid;
  /* The name and the most lines that a phrase takes. */
  min-block-size: calc(1.75rem + var(--phrase-lines, 2) * 1.3 * var(--phrase-size, 1.5rem));
}

.words > * {
  grid-area: 1 / 1;
  min-inline-size: 0;
}

.spoken {
  display: flex;
  flex-direction: column;
  align-items: start;
  gap: 0.25rem;
}
</style>
