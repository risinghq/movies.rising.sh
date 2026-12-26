<script setup lang="ts">
// Every other attribute goes to the input, not to the box around it.
defineOptions({ inheritAttrs: false });

defineProps<{ id: string; label: string }>();
defineSlots<{
  /** Fixed text before what is typed. */
  prefix?: () => unknown;
  /** The rule or the error, under the field. */
  default?: () => unknown;
}>();

const model = defineModel<string>({ required: true });
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.5">
    <label class="font-mono text-xs text-fg-muted" :for="id">{{ label }}</label>
    <div
      class="flex h-11 items-center rounded-md border border-border bg-bg-subtle px-3 font-mono text-sm transition-colors duration-150 hover:border-border-hover focus-within:(border-accent ring-1 ring-accent) sm:h-9"
    >
      <span v-if="$slots.prefix" class="text-fg-subtle"><slot name="prefix" /></span>
      <input
        v-bind="$attrs"
        :id="id"
        v-model="model"
        class="h-full min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-subtle"
      />
    </div>
    <slot />
  </div>
</template>
