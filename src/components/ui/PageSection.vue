<script setup lang="ts">
import SectionTitle from "./SectionTitle.vue";

defineProps<{ title: string; hint?: string }>();
defineSlots<{
  default: () => unknown;
  /** A link or a control on the title's line. */
  aside?: () => unknown;
}>();
</script>

<template>
  <section class="flex min-w-0 flex-col gap-4">
    <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
      <div class="flex min-w-0 flex-col gap-1">
        <SectionTitle>{{ title }}</SectionTitle>
        <p
          v-if="hint"
          class="max-w-[36rem] text-pretty font-mono text-xs leading-relaxed text-fg-subtle"
        >
          {{ hint }}
        </p>
      </div>
      <slot name="aside" />
    </div>
    <slot />
  </section>
</template>
