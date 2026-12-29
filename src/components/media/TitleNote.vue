<script setup lang="ts">
import "@risinghq/ui/theme/components.css";
import { nextTick, onMounted, ref, useId } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import { NOTE_MAX_LENGTH } from "@/shared/tracking";

/** Writes the member's note on a title. A failed save keeps the text in the box. */
const props = defineProps<{
  note: string | null;
  save: (note: string) => Promise<boolean>;
}>();
const emit = defineEmits<{ close: [] }>();

const id = useId();
const text = ref(props.note ?? "");
const isSaving = ref(false);
const box = ref<HTMLTextAreaElement | null>(null);

onMounted(async () => {
  await nextTick();
  box.value?.focus();
});

async function submit() {
  if (isSaving.value) return;
  isSaving.value = true;
  const isSaved = await props.save(text.value);
  isSaving.value = false;
  if (isSaved) emit("close");
}
</script>

<template>
  <form class="flex max-w-prose flex-col gap-2" @submit.prevent="submit">
    <label :for="id" class="text-xs text-fg-muted">note, only you can read it</label>
    <textarea
      :id="id"
      ref="box"
      v-model="text"
      data-slot="textarea"
      data-grow
      :maxlength="NOTE_MAX_LENGTH"
      @keydown.ctrl.enter.prevent="submit"
      @keydown.meta.enter.prevent="submit"
    />
    <div class="flex items-center gap-2">
      <Button type="submit" focusable-when-disabled :disabled="isSaving">
        {{ isSaving ? "saving..." : "save note" }}
      </Button>
      <Button variant="ghost" @click="emit('close')">cancel</Button>
    </div>
  </form>
</template>
