<script setup lang="ts">
import ButtonLink from "@/components/ui/ButtonLink.vue";

defineProps<{ page: number; pageCount: number; href: (page: number) => string }>();
</script>

<template>
  <nav aria-label="pages" class="flex items-center justify-between gap-4 pt-2">
    <ButtonLink v-if="page > 1" :href="href(page - 1)">newer</ButtonLink>
    <span v-else />
    <span class="text-xs text-fg-subtle">{{ page }} of {{ pageCount }}</span>
    <ButtonLink v-if="page < pageCount" :href="href(page + 1)">older</ButtonLink>
    <span v-else />
  </nav>
</template>
