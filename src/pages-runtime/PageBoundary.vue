<script setup lang="ts">
import { clientPageError } from "void/pages-client";
import { defineVaporAsyncComponent, onErrorCaptured, shallowRef, watch } from "vue";
import type { Boundary } from "./page-view";

/** Shows a `_error.vue` in place of the page when the page throws in the browser. */
const { boundary, generation } = defineProps<{ boundary: Boundary; generation: number }>();
const emit = defineEmits<{ fail: [] }>();

const error = shallowRef<{ status: number; message: string }>();
const ErrorPage = defineVaporAsyncComponent(() => boundary.load());

// Another page, another chance.
watch(
  () => generation,
  () => {
    error.value = undefined;
  },
);

onErrorCaptured((failure) => {
  // Void answers a page that fails on the server itself.
  if (import.meta.env.SSR || error.value) return;

  error.value = clientPageError(failure, import.meta.env.DEV);
  emit("fail");
  return false;
});
</script>

<template>
  <ErrorPage v-if="error" :error="error" />
  <slot v-else />
</template>
