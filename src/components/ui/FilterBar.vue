<!-- The filters of a list: menus side by side on a phone, chip groups split by thin rules
     on a wider screen. -->
<template>
  <div class="filter-bar flex flex-wrap items-center gap-2 sm:gap-x-3">
    <slot />
  </div>
</template>

<!-- Unscoped: :slotted() does not reach the root of a component passed in the slot. -->
<style>
@media (width >= 40rem) {
  .filter-bar > * + * {
    border-inline-start: 1px solid var(--border);
    padding-inline-start: 0.75rem;
  }
}
</style>
