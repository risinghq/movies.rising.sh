<script setup lang="ts">
import { computed } from "vue";
import TextField from "@/components/ui/TextField.vue";
import { isValidUsername, USERNAME_RULES } from "@/shared/types/identity";

const model = defineModel<string>({ required: true });

// The plugin lowercases on save; validate the value it will store.
const invalid = computed(
  () => model.value.length > 0 && !isValidUsername(model.value.toLowerCase()),
);
</script>

<template>
  <TextField
    id="username"
    v-model="model"
    label="username"
    type="text"
    required
    autocomplete="username"
    autocapitalize="none"
    spellcheck="false"
    :minlength="USERNAME_RULES.min"
    :maxlength="USERNAME_RULES.max"
    :aria-invalid="invalid"
    aria-describedby="username-rules"
    class="lowercase"
  >
    <template #prefix>/u/</template>
    <p
      id="username-rules"
      class="font-mono text-xs"
      :class="invalid ? 'text-danger' : 'text-fg-subtle'"
    >
      {{ USERNAME_RULES.min }} to {{ USERNAME_RULES.max }} characters: lowercase letters, numbers,
      underscore.
    </p>
  </TextField>
</template>
