<script setup lang="ts">
import type { Speaker } from "@/domain/voices/people";

defineProps<{ speaker: Speaker | null }>();
</script>

<template>
  <a
    v-if="speaker"
    :href="speaker.href"
    class="rounded text-[0.8125rem] text-fg-muted transition-colors hover:text-accent focus-ring"
  >
    {{ speaker.name }}
  </a>
  <span v-else class="text-[0.8125rem] text-fg-muted">someone else</span>
</template>
