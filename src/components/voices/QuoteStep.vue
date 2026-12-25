<script setup lang="ts">
import { computed } from "vue";
import type { QuoteSequence } from "@/composables/useQuoteSequence";

const props = defineProps<{ sequence: QuoteSequence; to: "previous" | "next" }>();

const look = computed(() =>
  props.to === "previous"
    ? { icon: "i-lucide:skip-back", isAtEnd: props.sequence.index === 0 }
    : { icon: "i-lucide:skip-forward", isAtEnd: !props.sequence.hasNext },
);
</script>

<template>
  <button
    type="button"
    :aria-label="`${to} quote`"
    :aria-disabled="look.isAtEnd"
    class="step focus-ring"
    @click="sequence[to]()"
  >
    <span :class="look.icon" class="size-4" aria-hidden="true" />
  </button>
</template>

<style scoped>
.step {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  inline-size: 2.75rem;
  block-size: 2.75rem;
  border-radius: 0.375rem;
  color: var(--fg-muted);
  transition:
    background-color 150ms ease-out,
    color 150ms ease-out;
}

/* It keeps the focus at either end, which `disabled` would drop. */
.step[aria-disabled="true"] {
  opacity: 0.35;
  cursor: default;
}

@media (hover: hover) and (pointer: fine) {
  .step:not([aria-disabled="true"]):hover {
    background: var(--bg-muted);
    color: var(--fg);
  }
}
</style>
