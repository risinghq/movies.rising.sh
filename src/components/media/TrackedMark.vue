<script setup lang="ts">
/** Says on a card that its title is already in the library. */
defineProps<{ label: string }>();
</script>

<template>
  <span class="inline-flex flex-none items-center gap-1 whitespace-nowrap text-xs text-fg-muted">
    <span class="i-lucide:check size-3 flex-none text-accent" aria-hidden="true" />
    {{ label }}
  </span>
</template>
