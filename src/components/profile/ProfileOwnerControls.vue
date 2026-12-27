<script setup lang="ts">
import { computed } from "vue";
import ButtonLink from "@/components/ui/ButtonLink.vue";

const props = defineProps<{ isPrivate: boolean }>();

const visibility = computed(() =>
  props.isPrivate
    ? { icon: "i-lucide:lock", label: "only you can see this page" }
    : { icon: "i-lucide:globe", label: "anyone can see this page" },
);
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
    <span class="inline-flex items-center gap-1.5 font-mono text-xs text-fg-subtle">
      <span class="size-3" :class="visibility.icon" aria-hidden="true" />
      {{ visibility.label }}
    </span>
    <ButtonLink href="/settings/profile">
      <span class="i-lucide:pencil size-3.5" aria-hidden="true" />
      edit profile
    </ButtonLink>
  </div>
</template>
