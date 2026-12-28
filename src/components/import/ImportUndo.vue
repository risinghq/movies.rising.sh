<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "@void/vue";
import { Button } from "@risinghq/ui/vapor/button";
import ErrorText from "@/components/ui/ErrorText.vue";
import { importMessage, undoImport } from "@/composables/useImportApi";

const props = defineProps<{ id: string }>();
const router = useRouter();

const undoing = ref(false);
const error = ref("");

async function undo() {
  undoing.value = true;
  error.value = "";
  const result = await undoImport(props.id);
  if (!result.ok) {
    undoing.value = false;
    error.value = importMessage(result.error);
    return;
  }
  void router.visit(`/import?id=${props.id}`, { replace: true });
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <Button class="self-start" focusable-when-disabled :disabled="undoing" @click="undo">
      <span class="i-lucide:undo-2 size-4" aria-hidden="true" />
      {{ undoing ? "undoing..." : "undo import" }}
    </Button>
    <p class="text-xs text-fg-subtle">
      undo removes the titles, plays and scores this import added. a title you already had keeps the
      changes made to it.
    </p>
    <ErrorText :message="error" />
  </div>
</template>
