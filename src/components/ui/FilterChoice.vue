<script setup lang="ts" generic="T extends string">
import { computed } from "vue";
import StatusMark from "@/components/media/StatusMark.vue";
import ChipGroup, { type ChipOption } from "./ChipGroup.vue";

/** One filter: a menu on a phone, where chips would not fit, and chips on a wider screen. */
const props = defineProps<{
  options: readonly ChipOption<T>[];
  label: string;
  /** Says what the menu does, where its words alone would not. */
  icon?: string;
  /** Shows the menu as its icon alone, where a phone has no room for the words. */
  iconOnly?: boolean;
  /** Keeps it a menu on every screen, for more choices than fit as chips. */
  menu?: boolean;
}>();

const model = defineModel<T>({ required: true });

const picked = computed(() => props.options.find((option) => option.value === model.value));
/** The first option is the one that leaves everything in. */
const narrows = computed(() => model.value !== props.options[0]?.value);

const menuText = (option: ChipOption<T>) =>
  option.count === undefined ? option.label : `${option.label} (${option.count})`;
</script>

<template>
  <div class="min-w-0">
    <div class="menu flex" :class="{ 'sm:hidden': !menu, active: menu && narrows }">
      <span v-if="icon" :class="icon" class="size-3.5 shrink-0 text-fg-subtle" aria-hidden="true" />
      <template v-if="!iconOnly">
        <StatusMark v-if="picked?.status" :status="picked.status" captioned />
        <span class="truncate" aria-hidden="true">{{ picked?.label }}</span>
        <span class="i-lucide:chevron-down size-3.5 shrink-0 text-fg-subtle" aria-hidden="true" />
      </template>
      <select v-model="model" :aria-label="label">
        <option v-for="option in options" :key="option.value" :value="option.value">
          {{ menuText(option) }}
        </option>
      </select>
    </div>

    <ChipGroup
      v-if="!menu"
      v-model="model"
      :options="options"
      :label="label"
      class="flex-wrap max-sm:hidden"
    />
  </div>
</template>

<style scoped>
/* No display here: it would beat the template's sm:hidden. */
.menu {
  position: relative;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  min-inline-size: 2.75rem;
  block-size: 2.75rem;
  padding-inline: 0.625rem 0.5rem;
  border: 1px solid var(--border);
  border-radius: 0.375rem;
  color: var(--fg);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
}

.menu.active {
  background: var(--bg-muted);
}

@media (width >= 40rem) {
  .menu {
    block-size: 2rem;
  }
}

.menu:has(select:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

/* The real control lies over the words, so it can keep the 16 px that stop iOS from zooming. */
.menu select {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  opacity: 0;
  cursor: pointer;
}
</style>
