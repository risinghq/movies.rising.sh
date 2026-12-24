<script setup lang="ts">
import { computed } from "vue";
import type { ClipState } from "@/composables/useClipPlayer";

const props = defineProps<{ state: ClipState; speakerName?: string }>();

const LOOKS: Record<ClipState, { icon: string; text: string }> = {
  idle: { icon: "i-lucide:play", text: "play" },
  loading: { icon: "i-lucide:loader-circle animate-spin", text: "pause" },
  playing: { icon: "i-lucide:pause", text: "pause" },
  paused: { icon: "i-lucide:play", text: "play" },
  failed: { icon: "i-lucide:rotate-cw", text: "try again" },
};

const look = computed(() => LOOKS[props.state]);
const label = computed(() =>
  props.speakerName ? `${look.value.text}, ${props.speakerName}` : look.value.text,
);
</script>

<template>
  <button
    type="button"
    :aria-label="label"
    class="inline-flex h-11 min-w-24 items-center justify-center gap-2 rounded-full border border-border bg-bg-subtle px-4 text-xs text-fg transition-colors hover:border-border-hover focus-ring sm:h-9"
  >
    <span :class="look.icon" class="size-3.5" aria-hidden="true" />
    {{ look.text }}
  </button>
</template>
