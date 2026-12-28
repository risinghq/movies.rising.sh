<script setup lang="ts">
/** Three lines of a text, and a way to the rest. `src/shell/disclose.ts` runs it. */
defineProps<{ text: string }>();
</script>

<template>
  <div class="clipped">
    <p class="text" v-text="text" />
    <button
      type="button"
      hidden
      class="accent-link"
      aria-expanded="false"
      data-press="toggle-clipped"
    >
      more
    </button>
  </div>
</template>

<style scoped>
.clipped {
  position: relative;
  min-width: 0;
  max-width: 68ch;
  font-family: var(--font-sans, sans-serif);
  font-size: 0.9375rem;
  line-height: 1.6;
}

.text {
  color: var(--fg-muted);
  text-wrap: pretty;
  white-space: pre-line;
}

.text:not([data-open]) {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

/* It lies on the end of the last line, so the page keeps its height when a
   script finds that the text is cut. */
button {
  position: absolute;
  inset-block-end: 0;
  inset-inline-end: 0;
  padding-inline-start: 3rem;
  background: linear-gradient(to right, transparent, var(--bg) 2.5rem);
  line-height: 1.5rem;
}

button::after {
  position: absolute;
  inset: -0.625rem 0;
  content: "";
}

button[hidden] {
  display: none;
}

[data-open] + button {
  position: relative;
  padding-inline-start: 0;
  background: none;
}
</style>
