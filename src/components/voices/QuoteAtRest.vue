<script setup lang="ts">
import type { HeardQuote } from "@/domain/voices/quotes";
import { firstWords } from "@/shared/spoken-words";

defineProps<{ quote: HeardQuote; language: string }>();
</script>

<template>
  <div class="flex flex-col gap-2">
    <p v-if="quote.context" :lang="language" class="font-sans text-sm text-fg-muted">
      {{ quote.context }}
    </p>
    <blockquote
      :lang="language"
      class="line-clamp-4 text-pretty font-sans text-lg leading-snug text-fg"
    >
      {{ firstWords(quote.lines) }}
    </blockquote>
  </div>
</template>
