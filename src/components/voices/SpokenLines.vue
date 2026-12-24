<script setup lang="ts">
import type { SpokenLine } from "@/domain/voices/quotes";

defineProps<{ lines: readonly SpokenLine[]; language: string }>();
</script>

<template>
  <ul class="flex flex-col gap-2">
    <li v-for="(line, index) in lines" :key="index" class="flex gap-2.5">
      <img
        v-if="line.speaker"
        :src="line.speaker.face"
        :alt="line.speaker.name"
        :title="line.speaker.name"
        width="24"
        height="24"
        loading="lazy"
        decoding="async"
        class="size-6 shrink-0 rounded-full object-cover"
      />
      <span
        v-else
        class="i-lucide:user-round m-0.5 size-5 shrink-0 text-fg-subtle"
        role="img"
        aria-label="someone else"
      />
      <p :lang="language" class="pt-0.5 font-sans text-sm leading-relaxed text-fg-muted">
        {{ line.text }}
      </p>
    </li>
  </ul>
</template>
