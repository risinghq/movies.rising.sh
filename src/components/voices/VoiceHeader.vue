<script setup lang="ts">
import type { Speaker } from "@/domain/voices/people";
import PageTitle from "@/components/ui/PageTitle.vue";
import HostFaces from "./HostFaces.vue";

/** Who a voice is. */
defineProps<{
  name: string;
  about: string;
  progress: string;
  origin: { href: string; label: string };
  hosts: readonly Speaker[];
}>();
</script>

<template>
  <header class="voice-header">
    <div class="flex min-w-0 flex-col gap-1.5 sm:gap-2">
      <PageTitle>{{ name }}</PageTitle>
      <p class="max-w-prose font-sans text-sm leading-relaxed text-fg-muted text-pretty">
        {{ about }}
      </p>
      <p class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle">
        <span>{{ progress }}</span>
        <a :href="origin.href" class="quiet-link rounded underline underline-offset-2">
          {{ origin.label }}
        </a>
      </p>
    </div>
    <HostFaces v-if="hosts.length" :hosts="hosts" />
  </header>
</template>

<style scoped>
.voice-header {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  font-family: var(--font-mono, monospace);
}

@media (width >= 64rem) {
  .voice-header {
    flex-direction: row;
    align-items: start;
    justify-content: space-between;
    gap: 3rem;
  }
}
</style>
