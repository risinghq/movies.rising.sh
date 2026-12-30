<script setup lang="ts">
import { computed } from "vue";
import type { SpokenLine } from "@/domain/voices/quotes";
import type { Turn } from "@/shared/spoken-words";
import { lastStarted } from "@/shared/spoken-words";
import { timestampText } from "@/shared/voices";
import SpeakerFace from "./SpeakerFace.vue";
import SpeakerName from "./SpeakerName.vue";

/** What one person says until someone else talks. */
const props = defineProps<{
  turn: Turn<SpokenLine>;
  /** Where the voice is. A resting turn belongs to a passage that is not playing. */
  place: "resting" | "said" | "now" | "ahead";
  /** The second of the clip. */
  seconds: number;
  loudness: number;
  /** The second of the episode at which the clip starts. */
  clipStart: number;
  language: string;
}>();
const emit = defineEmits<{ play: [] }>();

const isNow = computed(() => props.place === "now");
const wordIndex = computed(() =>
  isNow.value ? lastStarted(props.turn.starts, props.seconds) : -1,
);
const timestamp = computed(() =>
  timestampText(Math.floor(props.clipStart + (props.turn.starts[0] ?? 0))),
);
</script>

<template>
  <li class="turn" :class="place">
    <SpeakerFace
      :speaker="turn.line.speaker"
      :is-lit="place === 'resting' || isNow"
      :loudness="isNow ? loudness : null"
    />

    <div class="min-w-0">
      <p class="flex items-center gap-3 font-mono">
        <SpeakerName :speaker="turn.line.speaker" />
        <button
          type="button"
          :aria-label="`play from ${timestamp}`"
          class="time focus-ring"
          @click="emit('play')"
        >
          {{ timestamp }}
        </button>
      </p>

      <blockquote :lang="language" class="words">
        <template v-if="isNow">
          <template v-for="(word, index) in turn.words" :key="index">
            <span class="word" :class="{ heard: index < wordIndex, now: index === wordIndex }">{{
              word
            }}</span>{{ " " }}
          </template>
        </template>
        <template v-else>{{ turn.words.join(" ") }}</template>
      </blockquote>
    </div>
  </li>
</template>

<style scoped>
.turn {
  --face-size: 2.5rem;
  --unsaid: color-mix(in oklab, var(--fg) 45%, var(--bg));

  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 0.75rem;
}

.time {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
  /* A wider target, without moving the text. */
  margin-inline: -0.5rem;
  border-radius: 0.25rem;
  padding-inline: 0.5rem;
  color: var(--fg-subtle);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.words {
  max-inline-size: 38rem;
  margin: 0;
  color: var(--fg);
  font-family: var(--font-sans, sans-serif);
  font-size: 1.125rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
  text-wrap: pretty;
  transition: color 200ms ease-out;
}

.ahead .words,
.turn.now .words {
  color: var(--unsaid);
}

.word {
  transition: color 120ms ease-out;
}

.word.heard {
  color: var(--fg);
}

.word.now {
  color: var(--accent);
}

@media (width >= 48rem) {
  .turn {
    --face-size: 3rem;

    gap: 1.25rem;
  }

  .time {
    min-block-size: 1.75rem;
  }

  .words {
    font-size: 1.25rem;
  }
}

@media (hover: hover) and (pointer: fine) {
  .time:hover {
    color: var(--accent);
  }
}
</style>
