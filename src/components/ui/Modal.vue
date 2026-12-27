<script setup lang="ts">
import { useTemplateRef } from "vue";

/** A bare window with no title or close button, for the command palette. A
 * window with a title is the kit's `Dialog`. */
const emit = defineEmits<{ close: [] }>();

const dialog = useTemplateRef<HTMLDialogElement>("dialog");

function open() {
  dialog.value?.showModal();
}

function close() {
  dialog.value?.close();
}

function closeOnBackdrop(event: MouseEvent) {
  if (!dialog.value) return;

  const rect = dialog.value.getBoundingClientRect();
  const isOutside =
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom;

  if (isOutside) close();
}

defineExpose({ open, close });
</script>

<template>
  <dialog
    ref="dialog"
    closedby="any"
    class="m-auto max-h-[90vh] w-[calc(100%-2rem)] overflow-hidden overscroll-contain border border-border rounded-lg bg-bg p-6 text-fg shadow-xl focus-visible:(outline outline-accent/70)"
    @close="emit('close')"
    @click="closeOnBackdrop"
  >
    <slot />
  </dialog>
</template>

<style scoped>
dialog:modal::backdrop {
  background: color-mix(in oklch, var(--bg-elevated) 70%, transparent);
}

dialog::backdrop {
  pointer-events: none;
}

dialog {
  opacity: 0;
  transition: opacity 200ms ease;
  transition-behavior: allow-discrete;
}

dialog:modal {
  opacity: 1;
}

@starting-style {
  dialog:modal {
    opacity: 0;
  }
}
</style>
