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
    <div class="field flex items-center">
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
