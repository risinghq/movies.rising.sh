<script setup lang="ts">
/** The one button of a film card. It sits in the caption, never on the poster. */
defineProps<{ icon: string; label: string; busy?: boolean }>();
</script>

<template>
  <button
    type="button"
    class="card-action focus-ring"
    :aria-label="label"
    :title="label"
    :aria-busy="busy"
  >
    <span
      :class="busy ? 'i-lucide:loader-circle animate-spin' : icon"
      class="size-3.5"
      aria-hidden="true"
    />
  </button>
</template>

<style scoped>
.card-action {
  position: relative;
  display: grid;
  flex: none;
  width: 1.75rem;
  height: 1.75rem;
  place-items: center;
  border: 1px solid var(--border);
  border-radius: 999px;
  color: var(--fg-muted);
  transition:
    color 150ms ease-out,
    border-color 150ms ease-out;
}

/* A finger gets 44px around the small circle. */
.card-action::after {
  position: absolute;
  inset: -0.5rem;
  content: "";
}

.card-action:disabled {
  opacity: 0.4;
}

@media (hover: hover) and (pointer: fine) {
  .card-action:enabled:hover {
    border-color: var(--fg);
    color: var(--fg);
  }
}
</style>
