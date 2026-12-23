<script setup lang="ts">
import { Link } from "@void/vue";

defineProps<{ page: number; pageCount: number; href: (page: number) => string }>();
</script>

<template>
  <nav aria-label="pages" class="flex items-center justify-between gap-4 pt-2">
    <Link v-if="page > 1" :href="href(page - 1)" class="box-action">newer</Link>
    <span v-else />
    <span class="text-xs text-fg-subtle">{{ page }} of {{ pageCount }}</span>
    <Link v-if="page < pageCount" :href="href(page + 1)" class="box-action">older</Link>
    <span v-else />
  </nav>
</template>
