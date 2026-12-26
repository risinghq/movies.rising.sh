<script setup lang="ts">
/** A row with its text on the left and its films, as list items, on the right. */
defineProps<{ label: string }>();
</script>

<template>
  <article class="poster-row">
    <div class="flex min-w-0 flex-col items-start gap-2">
      <slot />
    </div>

    <ul class="films" :aria-label="label">
      <slot name="films" />
    </ul>
  </article>
</template>

<style scoped>
.poster-row {
  display: grid;
  gap: 1rem;
  padding-block: 1.5rem;
}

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
  .poster-row {
    grid-template-columns: 16rem minmax(0, 1fr);
    column-gap: 2.5rem;
  }

  .films {
    grid-auto-flow: row;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 1.5rem 1rem;
    overflow-x: visible;
  }
}
</style>
