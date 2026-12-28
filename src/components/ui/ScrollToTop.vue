<template>
  <button
    type="button"
    class="scroll-to-top fixed bottom-4 inset-ie-4 z-50 w-12 h-12 flex items-center justify-center rounded-full border border-border bg-bg-elevated text-fg-muted hover:text-fg shadow-lg"
    aria-label="scroll to top"
    data-press="scroll-top"
  >
    <span class="i-lucide:arrow-up w-5 h-5" aria-hidden="true" />
  </button>
</template>

<style scoped>
.scroll-to-top {
  visibility: hidden;
  opacity: 0;
  transform: translateY(0.5rem);
  transition:
    color 150ms,
    opacity 200ms,
    transform 200ms,
    visibility 200ms;
}

html[data-far-down] .scroll-to-top {
  visibility: visible;
  opacity: 1;
  transform: none;
}

html[data-far-down] .scroll-to-top:active {
  transform: scale(0.95);
}
</style>
