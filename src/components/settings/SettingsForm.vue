<script setup lang="ts">
import { computed } from "vue";
import ErrorText from "@/components/ui/ErrorText.vue";
import type { SaveAction } from "@/composables/useSaveAction";

const props = defineProps<{
  save: SaveAction;
  /** Whether the fields hold a change that can be saved. */
  canSave: boolean;
  /** What is wrong with the fields, before the server is asked. */
  problem?: string;
}>();
const emit = defineEmits<{ submit: [] }>();

const isBlocked = computed(() => !props.canSave || props.save.saving.value);
const buttonText = computed(() => {
  if (props.save.saving.value) return "saving";
  return props.save.saved.value && !props.canSave ? "saved" : "save";
});

function submit() {
  if (!isBlocked.value) emit("submit");
}
</script>

<template>
  <form class="flex flex-col gap-2 p-4" @submit.prevent="submit">
    <div class="flex items-end gap-2">
      <div class="flex min-w-0 flex-1 flex-col gap-4"><slot /></div>
      <!-- `disabled` would drop the keyboard focus the moment the save ends. -->
      <button
        type="submit"
        class="btn min-w-18 aria-disabled:(cursor-default text-fg-subtle hover:border-border)"
        :aria-disabled="isBlocked"
      >
        {{ buttonText }}
      </button>
    </div>
    <ErrorText :message="problem || save.error.value" />
  </form>
</template>
