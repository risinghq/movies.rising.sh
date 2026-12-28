<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{ companies: { name: string; href: string }[] }>();

const LIMIT = 3;
const hiddenCount = computed(() => props.companies.length - LIMIT);
</script>

<template>
  <span :data-folded="hiddenCount > 0 ? '' : null">
    <span
      v-for="(company, index) in companies"
      :key="company.href"
      :data-rest="index < LIMIT ? null : ''"
    >
      <span v-if="index > 0" class="text-fg-subtle" aria-hidden="true"> · </span>
      <a :href="company.href" class="detail-link">{{ company.name }}</a>
    </span>
    <button
      v-if="hiddenCount > 0"
      type="button"
      class="text-fg-subtle hover:text-fg transition-colors focus-ring"
      data-press="unfold"
    >
      <span aria-hidden="true">&nbsp;· </span>+{{ hiddenCount }} more
    </button>
  </span>
</template>
