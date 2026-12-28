<script setup lang="ts">
import { onMounted, ref } from "vue";
import { Dialog } from "@risinghq/ui/vapor/overlay";
import { useModKey } from "@/composables/useModKey";

const isOpen = ref(false);
const modKey = useModKey();

onMounted(() =>
  addEventListener("open:ShortcutsDialog", () => {
    isOpen.value = true;
  }),
);
</script>

<template>
  <Dialog v-model:open="isOpen" title="keyboard shortcuts">
    <section>
      <h3 class="mb-2 font-mono text-fg-subtle">global</h3>
      <ul class="flex flex-col gap-2">
        <li class="flex gap-2 items-center">
          <kbd class="kbd">{{ modKey }}K</kbd>
          <span>command palette</span>
        </li>
        <li class="flex gap-2 items-center">
          <kbd class="kbd">/</kbd>
          <span>focus search</span>
        </li>
        <li class="flex gap-2 items-center">
          <kbd class="kbd">?</kbd>
          <span>show keyboard hints</span>
        </li>
      </ul>
    </section>

    <section>
      <h3 class="mb-2 font-mono text-fg-subtle">search</h3>
      <ul class="flex flex-col gap-2">
        <li class="flex gap-2 items-center">
          <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd>
          <span>navigate results</span>
        </li>
        <li class="flex gap-2 items-center">
          <kbd class="kbd">Enter</kbd>
          <span>open result</span>
        </li>
      </ul>
    </section>
  </Dialog>
</template>

<style scoped>
.kbd {
  @apply items-center justify-center text-xs text-fg bg-bg-muted border border-border rounded px-2;
}
</style>
