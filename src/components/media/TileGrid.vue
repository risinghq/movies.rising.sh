<script setup lang="ts">
/** Lays out still tiles, each in its own `li`: one column, then two, then `columns` on a wide screen. */
defineProps<{ columns: 2 | 3 | 4 }>();
defineSlots<{ default: () => unknown }>();
</script>

<template>
  <ul class="tiles" :style="{ '--columns': columns }">
    <slot />
  </ul>
</template>

<style scoped>
.tiles {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
}

@media (width >= 40rem) {
  .tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }
}

@media (width >= 64rem) {
  .tiles {
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  }
}
</style>
