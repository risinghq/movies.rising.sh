<script setup lang="ts">
import { computed } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import type { QuoteSequence } from "@/composables/useQuoteSequence";
import { lastStarted, loudnessAt, turnsOf } from "@/shared/spoken-words";
import { postUrlAt } from "@/shared/voices";
import ConversationTurn from "./ConversationTurn.vue";

/** One passage of an episode, turn by turn, with its words lit as they are said. */
const props = defineProps<{
  quote: HeardQuote;
  sequence: QuoteSequence;
  postUrl: string;
  language: string;
}>();
const emit = defineEmits<{ play: [seconds: number] }>();

const turns = computed(() => turnsOf(props.quote.lines, (line) => line.speaker?.name));

const isHeard = computed(
  () => props.sequence.isSpoken && props.sequence.current.id === props.quote.id,
);
const seconds = computed(() => (isHeard.value ? props.sequence.seconds : 0));
const loudness = computed(() =>
  isHeard.value && props.sequence.state === "playing"
    ? loudnessAt(props.quote.clip.loudness, seconds.value)
    : 0,
);
const turnIndex = computed(() =>
  Math.max(
    0,
    lastStarted(
      turns.value.map((turn) => turn.starts[0]),
      seconds.value,
    ),
  ),
);

function placeOf(index: number) {
  if (!isHeard.value) return "resting";
  if (index === turnIndex.value) return "now";
  return index < turnIndex.value ? "said" : "ahead";
}
</script>

<template>
  <li class="flex flex-col gap-4">
    <p v-if="quote.context" :lang="language" class="font-sans text-sm text-fg-muted text-pretty">
      {{ quote.context }}
    </p>

    <ol class="flex flex-col gap-5 sm:gap-6">
      <ConversationTurn
        v-for="(turn, index) in turns"
        :key="index"
        :turn="turn"
        :place="placeOf(index)"
        :seconds="seconds"
        :loudness="loudness"
        :clip-start="quote.startsAtSeconds ?? 0"
        :language="language"
        @play="emit('play', turn.starts[0])"
      />
    </ol>

    <a
      v-if="quote.startsAtSeconds !== null"
      :href="postUrlAt(postUrl, quote.startsAtSeconds)"
      class="open-episode quiet-link"
    >
      open the episode here
    </a>
  </li>
</template>

<style scoped>
/* In line with the words, past the face. */
.open-episode {
  display: inline-flex;
  align-items: center;
  align-self: start;
  min-block-size: 2.75rem;
  margin-inline-start: 3.25rem;
  border-radius: 0.25rem;
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
}

@media (width >= 48rem) {
  .open-episode {
    min-block-size: 1.5rem;
    margin-inline-start: 4.25rem;
  }
}
</style>
