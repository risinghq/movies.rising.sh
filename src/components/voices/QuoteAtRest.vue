<script setup lang="ts">
import { computed } from "vue";
import type { HeardQuote, SpokenLine } from "@/domain/voices/quotes";
import SpeakerName from "./SpeakerName.vue";

const props = defineProps<{ quote: HeardQuote; language: string }>();

/** What each person says in turn, without what is said around the quote. */
const turns = computed(() => {
  const merged: Pick<SpokenLine, "speaker" | "text">[] = [];
  for (const { speaker, text } of props.quote.lines.filter((line) => line.main)) {
    const last = merged.at(-1);
    if (last && last.speaker?.name === speaker?.name) last.text += ` ${text}`;
    else merged.push({ speaker, text });
  }
  return merged;
});
</script>

<template>
  <div class="flex flex-col gap-3">
    <div v-for="(turn, index) in turns" :key="index" class="flex flex-col items-start gap-1">
      <SpeakerName v-if="turns.length > 1" :speaker="turn.speaker" />
      <blockquote :lang="language" class="text-pretty font-sans text-lg leading-snug text-fg">
        {{ turn.text }}
      </blockquote>
    </div>
    <p v-if="quote.context" :lang="language" class="font-sans text-sm text-fg-subtle">
      {{ quote.context }}
    </p>
  </div>
</template>
