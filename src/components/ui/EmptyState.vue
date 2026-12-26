<script setup lang="ts">
defineProps<{ icon: string; title: string }>();
defineSlots<{
  /** One sentence that says why, or what to do. */
  default?: () => unknown;
  /** The buttons or links that lead out. */
  actions?: () => unknown;
}>();
</script>

<template>
  <div class="flex flex-col items-center gap-3 py-14 text-center font-mono">
    <span :class="icon" class="size-10 text-fg-subtle" aria-hidden="true" />
    <p class="text-sm text-fg [overflow-wrap:anywhere]">{{ title }}</p>
    <p v-if="$slots.default" class="max-w-sm text-balance text-xs leading-relaxed text-fg-subtle">
      <slot />
    </p>
    <div v-if="$slots.actions" class="mt-2 flex flex-wrap justify-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>
