<script setup lang="ts">
import { statusLabel, type LibraryStatus } from "@/shared/library-status";
import StatusMark from "./StatusMark.vue";

/** A state as its mark and its word, where there is room for both. */
defineProps<{ status: LibraryStatus }>();
</script>

<template>
  <span class="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-fg-muted">
    <StatusMark :status="status" captioned />
    {{ statusLabel(status) }}
  </span>
</template>
