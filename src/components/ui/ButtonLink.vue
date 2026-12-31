<script setup lang="ts">
// The kit's button as a link inside the site. The kit's own LinkButton is a
// plain <a>.
defineProps<{ href: string; variant?: "primary" }>();
</script>

<template>
  <a :href="href" data-slot="button" :data-variant="variant"><slot /></a>
</template>
