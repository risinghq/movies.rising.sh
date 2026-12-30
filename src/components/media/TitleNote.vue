<script setup lang="ts">
import "@risinghq/ui/theme/components.css";
import { nextTick, ref } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import { Dialog } from "@risinghq/ui/vapor/overlay";
import { NOTE_MAX_LENGTH } from "@/shared/tracking";

/** The member's note on a title: one line on the page, and a window to read and
 * write it in. The line is as tall with a note as without, so nothing moves. */
const props = defineProps<{
  note: string | null;
  save: (note: string) => Promise<boolean>;
}>();

const isOpen = ref(false);
const isSaving = ref(false);
/** Null when nothing was typed since the last save. Closing the window keeps it. */
const draft = ref<string | null>(null);
const box = ref<HTMLTextAreaElement | null>(null);

async function open() {
  draft.value ??= props.note ?? "";
  isOpen.value = true;
  await nextTick();
  await nextTick();
  box.value?.focus();
}

function discard() {
  isOpen.value = false;
  draft.value = null;
}

/** A failed save leaves the window open with its text. */
async function submit() {
  if (isSaving.value) return;
  isSaving.value = true;
  const isSaved = await props.save(draft.value ?? "");
  isSaving.value = false;
  if (isSaved) discard();
}
</script>

<template>
  <button
    type="button"
    class="note-line rounded text-sm text-fg-muted transition-colors focus-ring"
    aria-haspopup="dialog"
    :aria-label="note ? `your note: ${note}` : undefined"
    @click="open"
  >
    <span class="i-lucide:pencil-line size-3.5 shrink-0" aria-hidden="true" />
    <span class="truncate">{{ note ?? "add a note" }}</span>
  </button>

  <Dialog
    v-model:open="isOpen"
    class="note-window"
    title="your note"
    description="only you can read it"
    :close-on-outside-press="false"
  >
    <form @submit.prevent="submit">
      <textarea
        ref="box"
        v-model="draft"
        aria-label="your note"
        data-slot="textarea"
        data-grow
        rows="5"
        :maxlength="NOTE_MAX_LENGTH"
        @keydown.ctrl.enter.prevent="submit"
        @keydown.meta.enter.prevent="submit"
      />
    </form>
    <template #actions>
      <Button variant="ghost" @click="discard">cancel</Button>
      <Button variant="primary" focusable-when-disabled :disabled="isSaving" @click="submit">
        {{ isSaving ? "saving..." : "save note" }}
      </Button>
    </template>
  </Dialog>
</template>

<style scoped>
.note-line {
  display: flex;
  align-items: center;
  align-self: start;
  gap: 0.5rem;
  max-inline-size: 100%;
  min-block-size: 2.75rem;
  text-align: start;
}

.note-line:hover {
  color: var(--fg);
}

/* The keyboard of a phone covers the lower half of the screen. */
@media (width < 40rem) {
  .note-window {
    margin-block: 3rem auto;
  }
}

@media (width >= 40rem) {
  .note-line {
    min-block-size: 1.75rem;
  }
}
</style>
