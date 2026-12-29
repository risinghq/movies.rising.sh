<!-- The filters of a list: one row of menus to slide on a phone, chip groups split by thin
     rules on a wider screen. -->
<template>
  <div class="filter-bar">
    <slot />
  </div>
</template>

<!-- Unscoped: :slotted() does not reach the root of a component passed in the slot. -->
<style>
.filter-bar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

@media (width < 40rem) {
  .filter-bar {
    /* Room for a focus ring, which a scroller would cut. */
    margin: -0.25rem;
    padding: 0.25rem;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .filter-bar > *,
  .filter-bar > .contents > * {
    flex: none;
  }
}

@media (width >= 40rem) {
  .filter-bar {
    flex-wrap: wrap;
    column-gap: 0.75rem;
    /* Every group has a rule before it; the one that starts a row is cut off. */
    margin-inline-start: calc(-0.75rem - 1px);
    clip-path: inset(-0.25rem -0.25rem -0.25rem 1px);
  }

  .filter-bar > * {
    border-inline-start: 1px solid var(--border);
    padding-inline-start: 0.75rem;
  }
}
</style>
