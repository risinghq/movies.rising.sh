<script setup lang="ts">
import { FormField } from "@risinghq/ui/vue/field";
import { Input, InputGroup } from "@ui-sdk/vue/input";

// Every other attribute goes to the input, not to the box around it.
defineOptions({ inheritAttrs: false });

defineProps<{
  label: string;
  /** The rule for what is typed, under the field. */
  hint?: string;
  /** What is wrong with it. Marks the field invalid. */
  error?: string;
}>();
defineSlots<{
  /** Fixed text before what is typed. */
  prefix?: () => unknown;
}>();

const model = defineModel<string>({ required: true });
</script>

<template>
  <FormField class="min-w-0" :label="label" :description="hint" :error="error">
    <InputGroup>
      <span v-if="$slots.prefix" class="text-fg-subtle"><slot name="prefix" /></span>
      <Input v-bind="$attrs" v-model="model" />
    </InputGroup>
  </FormField>
</template>
