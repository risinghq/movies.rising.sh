<script setup lang="ts">
import { defineAsyncComponent, ref } from "vue";
import { Link } from "@void/vue";
import { useModKey } from "@/composables/useModKey";

const ShortcutsDialog = defineAsyncComponent(() => import("@/components/ShortcutsDialog.vue"));

const modKey = useModKey();
/** Null until the first press, which is what loads the window. */
const isOpen = ref<boolean | null>(null);
</script>

<template>
  <footer class="border-t border-border mt-12">
    <div class="container min-h-14 flex items-center justify-between text-fg-subtle text-xs">
      <span class="font-mono">track</span>
      <button
        type="button"
        aria-haspopup="dialog"
        class="hidden sm:flex items-center gap-3 font-mono text-fg-subtle/60 hover:text-fg-subtle transition-colors focus-ring rounded"
        @click="isOpen = true"
      >
        <span><kbd class="font-mono">?</kbd> hints</span>
        <span aria-hidden="true">·</span>
        <span><kbd class="font-mono">/</kbd> search</span>
        <span aria-hidden="true">·</span>
        <span><kbd class="font-mono">{{ modKey }}K</kbd> palette</span>
      </button>
      <nav aria-label="site" class="flex items-center gap-3 font-mono">
        <Link class="quiet-link rounded" href="/about">about</Link>
        <a class="quiet-link rounded" href="https://rising.sh/privacy/#movies">privacy</a>
      </nav>
    </div>

    <ShortcutsDialog v-if="isOpen !== null" v-model:open="isOpen" />
  </footer>
</template>
