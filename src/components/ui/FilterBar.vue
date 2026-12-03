<!-- One line of chip groups, split by thin rules. On a phone it scrolls
     sideways to the screen edge instead of wrapping into a second block. -->
<template>
  <div
    class="filter-bar flex items-center gap-3 overflow-x-auto -mx-4 px-4 sm:(mx-0 px-0 flex-wrap overflow-visible gap-y-2)"
  >
    <slot />
  </div>
</template>

<!-- Unscoped: :slotted() does not reach the root of a component passed in the slot. -->
<style>
.filter-bar {
  scrollbar-width: none;
}

.filter-bar::-webkit-scrollbar {
  display: none;
}

.filter-bar > * + * {
  border-inline-start: 1px solid var(--border);
  padding-inline-start: 0.75rem;
}
</style>
