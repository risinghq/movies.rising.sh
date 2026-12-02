<script setup lang="ts">
import { nextTick, ref } from "vue";

// A row of text actions. An action whose undo is tedious carries a confirm,
// and asks inline before it runs instead of acting on one tap.
export type QuietAction = {
  label: string;
  run: () => void;
  confirm?: { question: string; yes: string; danger: boolean };
};

defineProps<{ actions: QuietAction[]; busy: boolean }>();

// A phone gets a 44px tap row; a pointer keeps the line as tight as text.
const row = "flex flex-wrap items-center gap-x-2";
const action =
  "min-h-11 -mx-1 px-1 sm:(min-h-0 mx-0 px-0) transition-colors disabled:opacity-60 focus-ring";

const asking = ref<QuietAction | null>(null);
const cancelButton = ref<HTMLButtonElement | null>(null);
const actionsRow = ref<HTMLElement | null>(null);

async function onAction(pressed: QuietAction) {
  if (!pressed.confirm) {
    pressed.run();
    return;
  }
  asking.value = pressed;
  // The pressed button is gone; keep keyboard focus inside the question.
  await nextTick();
  cancelButton.value?.focus();
}

async function onCancel() {
  const label = asking.value?.label;
  asking.value = null;
  await nextTick();
  actionsRow.value?.querySelector<HTMLElement>(`[data-action="${label}"]`)?.focus();
}

function onConfirm() {
  const confirmed = asking.value;
  asking.value = null;
  confirmed?.run();
}

const yesClass = (confirm: NonNullable<QuietAction["confirm"]>) =>
  confirm.danger ? "text-red-400 hover:text-red-300" : "text-fg";
</script>

<template>
  <div
    v-if="asking?.confirm"
    role="group"
    :aria-label="asking.confirm.question"
    class="flex flex-col gap-1 sm:gap-1.5"
    @keydown.escape="onCancel"
  >
    <p class="text-fg-muted">{{ asking.confirm.question }}</p>
    <div :class="row">
      <button
        type="button"
        :class="[action, yesClass(asking.confirm)]"
        :disabled="busy"
        @click="onConfirm"
      >
        {{ asking.confirm.yes }}
      </button>
      <span class="text-fg-subtle/50" aria-hidden="true">·</span>
      <button
        ref="cancelButton"
        type="button"
        :class="[action, 'text-fg-subtle hover:text-fg']"
        @click="onCancel"
      >
        cancel
      </button>
    </div>
  </div>
  <div v-else ref="actionsRow" :class="row">
    <template v-for="(item, i) in actions" :key="item.label">
      <span v-if="i > 0" class="text-fg-subtle/50" aria-hidden="true">·</span>
      <button
        :data-action="item.label"
        type="button"
        :class="[action, 'text-fg-subtle hover:text-fg']"
        :disabled="busy"
        @click="onAction(item)"
      >
        {{ item.label }}
      </button>
    </template>
  </div>
</template>
