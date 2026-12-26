<script setup lang="ts">
import ErrorText from "@/components/ui/ErrorText.vue";

defineProps<{ title: string; hint?: string; problem?: string }>();
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 font-mono">
    <div class="flex min-w-0 flex-col gap-1">
      <span class="text-sm text-fg [overflow-wrap:anywhere]">{{ title }}</span>
      <span v-if="hint" class="text-xs text-fg-subtle">{{ hint }}</span>
    </div>
    <slot />
    <ErrorText class="basis-full" :message="problem ?? ''" />
  </div>
</template>
