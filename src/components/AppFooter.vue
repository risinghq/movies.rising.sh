<script setup lang="ts">
import { useRouter } from "@void/vue";
import PaletteKey from "@/components/ui/PaletteKey.vue";
import ShortcutsDialog from "@/islands/ShortcutsDialog.vue";
import { Island } from "@/pages-runtime/Island";

const { path } = useRouter();
</script>

<template>
  <footer class="border-t border-border mt-12">
    <div class="container min-h-14 flex items-center justify-between text-fg-subtle text-xs">
      <span class="font-mono">track</span>
      <button
        type="button"
        aria-haspopup="dialog"
        class="hidden sm:flex items-center gap-3 font-mono text-fg-subtle/60 hover:text-fg-subtle transition-colors focus-ring rounded"
        data-press="shortcuts"
      >
        <span><kbd class="font-mono">?</kbd> hints</span>
        <span aria-hidden="true">·</span>
        <span><kbd class="font-mono">/</kbd> search</span>
        <span aria-hidden="true">·</span>
        <span><PaletteKey class="font-mono" /> palette</span>
      </button>
      <nav aria-label="site" class="flex items-center gap-3 font-mono">
        <a
          class="quiet-link rounded"
          href="/about"
          :aria-current="path === '/about' ? 'page' : undefined"
        >
          about
        </a>
        <a class="quiet-link rounded" href="https://rising.sh/privacy/#movies">privacy</a>
      </nav>
    </div>

    <Island :of="ShortcutsDialog" wake="call" />
  </footer>
</template>
