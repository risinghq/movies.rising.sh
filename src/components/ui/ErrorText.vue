<script setup lang="ts">
defineProps<{ message: string }>();
</script>

<template>
  <!-- The region stays on the page, so a screen reader announces the text that enters it. -->
  <p role="alert" class="font-mono text-xs text-danger empty:sr-only" v-text="message" />
</template>
