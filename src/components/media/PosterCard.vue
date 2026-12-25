<script setup lang="ts">
import { Link } from "@void/vue";
import Poster from "./Poster.vue";

defineProps<{
  title: string;
  subtitle?: string | null;
  year?: string | null;
  posterPath?: string | null;
  slug: string;
  seen?: boolean;
}>();
</script>

<template>
  <Link :href="`/media/${slug}`" class="group flex flex-col gap-2 focus-ring rounded-lg">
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
    <div class="flex flex-col gap-0.5 min-w-0">
      <span
        class="font-mono text-xs leading-snug line-clamp-2 text-fg group-hover:text-accent transition-colors"
      >
        {{ title }}
      </span>
      <span v-if="subtitle" class="font-mono text-[0.7rem] text-fg-muted leading-snug line-clamp-1">
        {{ subtitle }}
      </span>
      <span v-if="year" class="font-mono text-[0.65rem] text-fg-subtle">{{ year }}</span>
    </div>
  </Link>
</template>
