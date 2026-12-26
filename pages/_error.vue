<script setup lang="ts">
import { Link, useRouter } from "@void/vue";
import EmptyState from "@/components/ui/EmptyState.vue";

// Void's ErrorPageProps, inline: the SFC compiler cannot resolve imported types.
defineProps<{ error: { status: number; message: string } }>();
const router = useRouter();
</script>

<template>
  <main class="page-shell">
    <h1 class="sr-only">this page didn't load</h1>
    <EmptyState icon="i-lucide:cloud-alert" title="this page didn't load">
      {{
        error.status >= 500 ? "something failed on our side. try again in a moment." : error.message
      }}
      <template #actions>
        <button type="button" class="btn" @click="router.refresh()">try again</button>
        <Link href="/" class="btn">home</Link>
      </template>
    </EmptyState>
  </main>
</template>
