<script setup lang="ts">
/** Three lines of a text, and a way to the rest. `src/shell/disclose.ts` runs it. */
defineProps<{ text: string }>();
</script>

<template>
  <div class="flex min-w-0 flex-col items-start gap-2">
    <p class="text" v-text="text" />
    <button
      type="button"
      hidden
      class="accent-link -my-2 min-h-11 sm:(my-0 min-h-6)"
      aria-expanded="false"
      data-press="toggle-clipped"
    >
      more
    </button>
  </div>
</template>

<style scoped>
.text {
  max-width: 68ch;
  color: var(--fg-muted);
  font-family: var(--font-sans, sans-serif);
  font-size: 0.9375rem;
  line-height: 1.6;
  text-wrap: pretty;
  white-space: pre-line;
}

.text:not([data-open]) {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

button[hidden] {
  display: none;
}
</style>
