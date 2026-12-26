<script setup lang="ts">
import { onMounted, ref } from "vue";

defineProps<{ text: string }>();

const expanded = ref(false);
const el = ref<HTMLElement>();
const clipped = ref(false);

onMounted(() => {
  if (el.value) clipped.value = el.value.scrollHeight > el.value.clientHeight + 1;
});
</script>

<template>
  <div class="flex flex-col items-start gap-2 min-w-0">
    <p
      ref="el"
      class="max-w-[68ch] whitespace-pre-line font-sans text-[0.9375rem] leading-[1.6] text-fg-muted text-pretty"
      :class="{ 'line-clamp-3': !expanded }"
      v-text="text"
    />
    <button
      v-if="clipped"
      type="button"
      class="accent-link -my-2 min-h-11 sm:(my-0 min-h-6)"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      {{ expanded ? "less" : "more" }}
    </button>
  </div>
</template>
