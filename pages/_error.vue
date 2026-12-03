<script setup lang="ts">
import { Link, useRouter } from "@void/vue";

// Void's ErrorPageProps, inline: the SFC compiler cannot resolve imported types.
defineProps<{ error: { status: number; message: string } }>();
const router = useRouter();
</script>

<template>
  <main class="container flex flex-col items-center gap-3 py-20 text-center">
    <span class="i-lucide:cloud-alert w-10 h-10 text-fg-subtle" aria-hidden="true" />
    <h1 class="font-mono text-sm text-fg">this page didn't load</h1>
    <p class="max-w-xs text-xs text-fg-subtle text-balance">
      {{
        error.status >= 500 ? "something failed on our side. try again in a moment." : error.message
      }}
    </p>
    <div class="mt-2 flex gap-2">
      <button type="button" class="title-button" @click="router.refresh()">try again</button>
      <Link href="/" class="title-button">home</Link>
    </div>
  </main>
</template>
