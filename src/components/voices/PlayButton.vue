<script setup lang="ts">
import { computed, ref } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import type { QuoteSequence } from "@/composables/useQuoteSequence";

const props = defineProps<{
  sequence: QuoteSequence;
  filmTitle: string;
  variant?: "primary";
}>();

const button = ref<HTMLButtonElement | null>(null);

const look = computed(() => {
  const { state, isPlaying, isDone } = props.sequence;
  if (state === "failed") return { icon: "i-lucide:rotate-cw", text: "retry" };
  if (state === "loading") return { icon: "i-lucide:loader-circle animate-spin", text: "pause" };
  if (isPlaying) return { icon: "i-lucide:pause", text: "pause" };
  if (isDone) return { icon: "i-lucide:rotate-ccw", text: "replay" };
  return { icon: "i-lucide:play", text: "play" };
});

defineExpose({ focus: () => button.value?.focus({ preventScroll: true }) });
</script>

<template>
  <Button ref="button" :variant="variant" :aria-label="`${look.text}, ${filmTitle}`">
    <span :class="look.icon" class="size-4" aria-hidden="true" />
    {{ look.text }}
  </Button>
</template>
