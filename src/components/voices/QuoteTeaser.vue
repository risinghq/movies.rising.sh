<script setup lang="ts">
import { computed } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import { firstWords, openingOf, rowsOf } from "@/shared/spoken-words";
import "./phrase.css";

/** The start of a quote, set like a spoken phrase, so nothing moves when the voice starts. */
const props = defineProps<{ quote: HeardQuote; language: string }>();

const rows = computed(() => rowsOf(openingOf(firstWords(props.quote.lines))));
</script>

<template>
  <blockquote :lang="language" class="phrase">
    <span v-for="(row, place) in rows" :key="place" class="phrase-row">{{ row }} </span>
  </blockquote>
</template>
