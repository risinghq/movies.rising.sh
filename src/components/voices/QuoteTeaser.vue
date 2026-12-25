<script setup lang="ts">
import { computed } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import { mainText, openingOf } from "@/shared/spoken-words";
import SpeakerName from "./SpeakerName.vue";

const props = defineProps<{ quote: HeardQuote; language: string }>();

const speaker = computed(() => props.quote.lines.find((line) => line.main)?.speaker ?? null);
</script>

<template>
  <div class="flex flex-col items-start gap-1">
    <SpeakerName :speaker="speaker" />
    <blockquote :lang="language" class="opening">{{ openingOf(mainText(quote.lines)) }}</blockquote>
  </div>
</template>

<style scoped>
/* Set like a spoken phrase, so nothing moves when the voice starts. */
.opening {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: var(--phrase-lines, 2);
  color: var(--fg);
  font-family: var(--font-sans, sans-serif);
  font-size: var(--phrase-size, 1.5rem);
  font-weight: 500;
  line-height: 1.3;
}
</style>
