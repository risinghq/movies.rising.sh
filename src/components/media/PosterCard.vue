<script setup lang="ts">
import Poster from "./Poster.vue";

defineProps<{
  title: string;
  subtitle?: string | null;
  year?: string | null;
  posterPath?: string | null;
  slug: string;
  seen?: boolean;
  /** Never cuts the title, for films whose names differ only at the end. */
  wholeTitle?: boolean;
}>();
</script>

<template>
  <a :href="`/media/${slug}`" class="group flex flex-col gap-2 focus-ring rounded-lg">
    <Poster :path="posterPath" :title="title">
      <span
        v-if="seen"
        class="absolute top-1.5 left-1.5 z-10 inline-flex items-center justify-center size-5 rounded-full bg-bg/80 backdrop-blur-sm border border-border/50 text-accent"
        title="seen"
      >
        <span class="i-lucide:check w-3 h-3" aria-hidden="true" />
        <span class="sr-only">seen</span>
      </span>
    </Poster>
    <div class="flex flex-1 flex-col gap-0.5 min-w-0">
      <span
        class="font-mono text-xs leading-snug text-fg group-hover:text-accent transition-colors"
        :class="wholeTitle ? 'wrap-anywhere' : 'line-clamp-2'"
      >
        {{ title }}
      </span>
      <span v-if="subtitle" class="font-mono text-xs text-fg-muted leading-snug line-clamp-1">
        {{ subtitle }}
      </span>
      <!-- At the foot of the card, so the years of a row line up where a title wraps. -->
      <span v-if="year" class="mt-auto font-mono text-xs text-fg-subtle">{{ year }}</span>
    </div>
  </a>
</template>
