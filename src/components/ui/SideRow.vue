<script setup lang="ts">
/** A row with its text on the left and what it is about on the right. */
</script>

<template>
  <article class="side-row">
    <div class="flex min-w-0 flex-col items-start gap-2">
      <slot />
    </div>
    <slot name="content" />
  </article>
</template>

<style scoped>
.side-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  padding-block: 1.5rem;
  /* Out of view it costs no layout, and it keeps this height until it was seen once. */
  content-visibility: auto;
  contain-intrinsic-block-size: auto 32rem;
  /* The focus ring of a link at the edge. */
  overflow-clip-margin: 6px;
}

@media (width >= 48rem) {
  .side-row {
    grid-template-columns: 16rem minmax(0, 1fr);
    column-gap: 2.5rem;
    contain-intrinsic-block-size: auto 23rem;
  }
}
</style>
