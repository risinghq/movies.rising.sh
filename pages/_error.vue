<script setup lang="ts">
import ButtonLink from "@/components/ui/ButtonLink.vue";
import EmptyState from "@/components/ui/EmptyState.vue";

// Void's ErrorPageProps, inline: the SFC compiler cannot resolve imported types.
defineProps<{ error: { status: number; message: string } }>();
</script>

<template>
  <main class="page-shell">
    <h1 class="sr-only">this page didn't load</h1>
    <EmptyState icon="i-lucide:cloud-alert" title="this page didn't load">
      {{
        error.status >= 500 ? "something failed on our side. try again in a moment." : error.message
      }}
      <template #actions>
        <ButtonLink href="">try again</ButtonLink>
        <ButtonLink href="/">home</ButtonLink>
      </template>
    </EmptyState>
  </main>
</template>
