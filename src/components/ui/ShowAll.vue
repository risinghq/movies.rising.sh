<script setup lang="ts">
/** The end of a `data-folded` list. It shows the items marked `data-rest`. */
defineProps<{ count: number }>();
</script>

<template>
  <button
    type="button"
    class="min-h-11 self-start font-mono text-xs text-fg-muted transition-colors hover:text-accent sm:min-h-6"
    data-press="unfold"
  >
    show all {{ count }}
  </button>
</template>
