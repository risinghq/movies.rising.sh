<script setup lang="ts">
import PageTitle from "./PageTitle.vue";

defineProps<{ title: string }>();
defineSlots<{
  /** One sentence under the title. */
  default?: () => unknown;
}>();
</script>

<template>
  <header class="flex flex-col gap-1.5 sm:gap-2">
    <PageTitle>{{ title }}</PageTitle>
    <p
      v-if="$slots.default"
      class="max-w-[36rem] text-pretty font-mono text-xs leading-relaxed text-fg-muted sm:text-[0.8125rem]"
    >
      <slot />
    </p>
  </header>
</template>
