<script setup lang="ts">

// A title still being hydrated has no slug yet, so it renders without a link.
defineProps<{ slug?: string | null }>();
</script>

<template>
  <a v-if="slug" :href="`/media/${slug}`"><slot /></a>
  <span v-else><slot /></span>
</template>
