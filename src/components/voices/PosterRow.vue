<script setup lang="ts">
import SideRow from "@/components/ui/SideRow.vue";

/** A side row about films, given as list items. */
defineProps<{ label: string }>();
</script>

<template>
  <SideRow>
    <slot />

    <template #content>
      <ul class="films" :aria-label="label">
        <slot name="films" />
      </ul>
    </template>
  </SideRow>
</template>

<style scoped>
/* On a phone the films scroll sideways, and the cut one shows that there are more. */
.films {
  display: grid;
  grid-auto-columns: 7.5rem;
  grid-auto-flow: column;
  gap: 0.75rem;
  overflow-x: auto;
  scrollbar-width: none;
}

@media (width >= 48rem) {
  .films {
    grid-auto-flow: row;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 1.5rem 1rem;
    overflow-x: visible;
  }
}
</style>
