<script setup lang="ts">
defineProps<{ name: string; brings: string }>();
</script>

<template>
  <li class="flex flex-col gap-3 rounded-lg border border-border bg-bg-subtle p-4">
    <div class="flex flex-col gap-1 font-mono">
      <span class="text-sm text-fg">{{ name }}</span>
      <p class="text-xs leading-relaxed text-fg-muted">{{ brings }}</p>
      <p v-if="$slots.note" class="text-xs text-fg-subtle"><slot name="note" /></p>
    </div>
    <div class="mt-auto"><slot /></div>
  </li>
</template>
