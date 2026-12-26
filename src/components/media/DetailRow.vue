<script setup lang="ts">
defineProps<{ label: string }>();
</script>

<template>
  <div
    class="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-x-4"
  >
    <dt class="text-fg-subtle">{{ label }}</dt>
    <dd class="text-fg">
      <slot />
    </dd>
  </div>
</template>
