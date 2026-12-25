<script setup lang="ts">
import { Link } from "@void/vue";
import type { Speaker } from "@/domain/voices/quotes";

defineProps<{ speaker: Speaker | null }>();
</script>

<template>
  <Link
    v-if="speaker"
    :href="speaker.href"
    class="rounded text-[0.8125rem] text-fg-muted transition-colors hover:text-accent focus-ring"
  >
    {{ speaker.name }}
  </Link>
  <span v-else class="text-[0.8125rem] text-fg-muted">someone else</span>
</template>
