<script setup lang="ts">
/** Says on a card that its title is already in the library. */
defineProps<{ label: string }>();
</script>

<template>
  <span class="inline-flex items-center gap-1 text-[0.65rem] text-fg-muted">
    <span class="i-lucide:check size-3 flex-none text-accent" aria-hidden="true" />
    {{ label }}
  </span>
</template>
