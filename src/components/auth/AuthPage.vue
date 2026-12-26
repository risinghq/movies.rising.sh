<script setup lang="ts">
import PageHeader from "@/components/ui/PageHeader.vue";

defineProps<{ title: string }>();
defineSlots<{ intro?: () => unknown; default: () => unknown }>();
</script>

<template>
  <main class="page-shell">
    <div class="mx-auto flex w-full max-w-sm flex-col gap-6">
      <PageHeader :title="title">
        <template v-if="$slots.intro" #default><slot name="intro" /></template>
      </PageHeader>
      <slot />
    </div>
  </main>
</template>
