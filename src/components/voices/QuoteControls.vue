<script setup lang="ts">
import { computed, ref } from "vue";
import type { QuoteSequence } from "@/composables/useQuoteSequence";

const props = defineProps<{ sequence: QuoteSequence; filmTitle: string }>();
const emit = defineEmits<{ toggle: [] }>();

const playButton = ref<HTMLButtonElement | null>(null);

const look = computed(() => {
  const { state, isPlaying, isDone } = props.sequence;
  if (state === "failed") return { icon: "i-lucide:rotate-cw", text: "try again" };
  if (state === "loading") return { icon: "i-lucide:loader-circle animate-spin", text: "pause" };
  if (isPlaying) return { icon: "i-lucide:pause", text: "pause" };
  if (isDone) return { icon: "i-lucide:rotate-ccw", text: "play again" };
  return { icon: "i-lucide:play", text: "play" };
});

defineExpose({ focus: () => playButton.value?.focus({ preventScroll: true }) });
</script>

<template>
  <div class="flex items-center gap-2">
    <button
      v-if="sequence.count > 1"
      type="button"
      aria-label="previous quote"
      :aria-disabled="sequence.index === 0"
      class="step focus-ring"
      @click="sequence.previous"
    >
      <span class="i-lucide:skip-back size-4" aria-hidden="true" />
    </button>
    <button
      ref="playButton"
      type="button"
      :aria-label="`${look.text}, ${filmTitle}`"
      class="play focus-ring"
      @click="emit('toggle')"
    >
      <span :class="look.icon" class="size-4" aria-hidden="true" />
      {{ look.text }}
    </button>
    <button
      v-if="sequence.count > 1"
      type="button"
      aria-label="next quote"
      :aria-disabled="!sequence.hasNext"
      class="step focus-ring"
      @click="sequence.next"
    >
      <span class="i-lucide:skip-forward size-4" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.play,
.step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  block-size: 2.75rem;
  border-radius: 999px;
  transition:
    background-color 150ms ease-out,
    color 150ms ease-out;
}

.play {
  gap: 0.5rem;
  /* As wide as "play again", so the buttons beside it keep still. */
  min-inline-size: 8.75rem;
  padding-inline: 1.125rem;
  background: var(--fg);
  color: var(--bg);
  font-size: 0.8125rem;
}

.step {
  inline-size: 2.75rem;
  color: var(--fg-muted);
}

/* It keeps the focus at either end, which `disabled` would drop. */
.step[aria-disabled="true"] {
  opacity: 0.35;
  cursor: default;
}

@media (hover: hover) and (pointer: fine) {
  .play:hover {
    background: color-mix(in oklab, var(--fg) 85%, var(--bg));
  }

  .step:not([aria-disabled="true"]):hover {
    background: var(--bg-muted);
    color: var(--fg);
  }
}
</style>
