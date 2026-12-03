<script setup lang="ts">
import { computed } from "vue";

// A 5 or 10 point scale is a row of cells, one tap to rate. A 100 point scale
// is too fine for cells, so it is a number box. Rating 0 clears the score.
// On a phone, ten cells cannot reach 44px wide in the column; they get the
// 44px height only.
const props = defineProps<{ value: number | null; max: number; disabled: boolean }>();
const emit = defineEmits<{ change: [value: number] }>();

const cells = computed(() =>
  props.max <= 10 ? Array.from({ length: props.max }, (_, i) => i + 1) : [],
);

function onCell(cell: number) {
  emit("change", cell === props.value ? 0 : cell);
}

function onBox(e: Event) {
  const target = e.target as HTMLInputElement;
  emit("change", Number(target.value));
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
    <span id="rating-label" class="text-xs text-fg-subtle">your rating</span>
    <div
      v-if="cells.length"
      role="group"
      aria-labelledby="rating-label"
      class="flex"
      :class="max === 5 ? 'gap-1 sm:gap-1.5' : 'gap-1'"
    >
      <button
        v-for="cell in cells"
        :key="cell"
        type="button"
        class="grid place-items-center rounded text-xs tabular-nums transition-colors focus-ring disabled:opacity-60"
        :class="[
          max === 5 ? 'size-11 sm:size-8' : 'h-11 w-6.5 sm:(h-8 w-6)',
          value !== null && cell <= value
            ? 'bg-fg text-bg'
            : 'bg-bg-muted text-fg-subtle hover:text-fg',
        ]"
        :aria-pressed="cell === value"
        :aria-label="`${cell} of ${max}`"
        :disabled="disabled"
        @click="onCell(cell)"
      >
        {{ cell }}
      </button>
    </div>
    <div v-else class="flex items-center gap-2">
      <input
        type="number"
        inputmode="numeric"
        min="0"
        :max="max"
        :value="value ?? ''"
        placeholder="-"
        :disabled="disabled"
        class="number w-14 text-right"
        aria-labelledby="rating-label"
        @change="onBox"
      />
      <span class="text-xs text-fg-subtle">/ {{ max }}</span>
    </div>
  </div>
</template>
