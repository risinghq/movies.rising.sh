<script setup lang="ts">
import type { HeardQuote } from "@/domain/voices/quotes";
import QuoteStage from "@/components/voices/QuoteStage.vue";

/** What a voice says about one title in one post. */
defineProps<{
  quotes: HeardQuote[];
  film: { title: string; posterPath: string | null };
  postUrl: string;
  language: string;
}>();
</script>

<template>
  <QuoteStage :quotes="quotes" :film="film" :post-url="postUrl" :language="language" />
</template>
