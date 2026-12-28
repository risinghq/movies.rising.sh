<script setup lang="ts">
import { ref } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import TextField from "@/components/ui/TextField.vue";

const slug = ref("");
const message = ref("");
const busy = ref(false);

async function post(path: string, body: unknown = {}) {
  busy.value = true;
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    message.value = await outcomeText(response);
  } catch {
    message.value = "no answer from the server";
  } finally {
    busy.value = false;
  }
}

async function outcomeText(response: Response) {
  const data = (await response.json()) as { error?: string; enqueued?: number };
  if (!response.ok) return data.error ?? "failed";
  return data.enqueued === undefined ? "done" : `done: ${data.enqueued} queued`;
}
</script>

<template>
  <div class="flex flex-wrap items-end gap-2">
    <form class="flex items-end gap-2" @submit.prevent="post('/api/admin/index-title', { slug })">
      <TextField id="title-slug" v-model="slug" label="title slug" type="text" />
      <Button type="submit" focusable-when-disabled :disabled="busy || !slug">index title</Button>
    </form>
    <Button focusable-when-disabled :disabled="busy" @click="post('/api/admin/reconcile')">
      run refresh now
    </Button>
  </div>
  <p role="status" class="font-mono text-xs text-fg-subtle empty:sr-only">{{ message }}</p>
</template>
