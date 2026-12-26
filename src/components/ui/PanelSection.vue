<script setup lang="ts">
import PageSection from "./PageSection.vue";

defineProps<{ title: string; hint?: string }>();
</script>

<template>
  <PageSection :title="title" :hint="hint">
    <div class="panel"><slot /></div>
  </PageSection>
</template>
