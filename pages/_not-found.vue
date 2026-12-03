<script setup lang="ts">
import { Link } from "@void/vue";

// Void passes an `error` prop this page does not show; keep it off the markup.
defineOptions({ inheritAttrs: false });
</script>

<template>
  <main class="container flex flex-col items-center gap-3 py-20 text-center">
    <span class="i-lucide:film w-10 h-10 text-fg-subtle" aria-hidden="true" />
    <h1 class="font-mono text-sm text-fg">nothing at this address</h1>
    <p class="max-w-xs text-xs text-fg-subtle text-balance">
      the link may be wrong or out of date. search for the title or person instead.
    </p>
    <Link href="/search" class="title-button mt-2">search</Link>
  </main>
</template>
