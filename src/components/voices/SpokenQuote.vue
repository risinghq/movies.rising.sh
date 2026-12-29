<script setup lang="ts">
import { computed } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import type { QuoteSequence } from "@/composables/useQuoteSequence";
import { lastStarted, loudnessAt, phrasesOf } from "@/shared/spoken-words";
import QuoteAtRest from "./QuoteAtRest.vue";
import SpeakerFaces from "./SpeakerFaces.vue";
import SpokenPhrase from "./SpokenPhrase.vue";

const props = defineProps<{
  sequence: QuoteSequence;
  /** Each of these holds its space, so the page keeps still from one to the next. */
  quotes: readonly HeardQuote[];
  language: string;
}>();
defineSlots<{
  /** A quote that is not playing. Without it, the whole quote shows. */
  rest?: (slot: { quote: HeardQuote }) => unknown;
  /** Between the speakers and their words. */
  controls?: () => unknown;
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
  <div class="spoken-quote flex flex-col gap-3">
    <SpeakerFaces :lines="quote.lines" :spoken-line="spokenLine" :loudness="loudness" />

    <slot name="controls" />

    <div class="words">
      <div
        v-for="resting in quotes"
        :key="resting.id"
        :class="{ invisible: spokenLine || resting.id !== quote.id }"
      >
        <slot name="rest" :quote="resting">
          <QuoteAtRest :quote="resting" :language="language" />
        </slot>
      </div>
      <SpokenPhrase
        v-if="spokenLine"
        :key="`${quote.id}:${phraseIndex}`"
        :phrase="phrase"
        :word-index="wordIndex"
        :language="language"
      />
    </div>
  </div>
</template>

<style scoped>
/* The words take their size from this width. */
.spoken-quote {
  container-type: inline-size;
}

.words {
  display: grid;
  /* The two rows of a phrase. */
  min-block-size: calc(2 * 1.3 * min(var(--phrase-size, 1.5rem), 100cqi / 15));
}

.words > * {
  grid-area: 1 / 1;
  min-inline-size: 0;
}
</style>
