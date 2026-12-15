<script setup lang="ts">
import { Link } from "@void/vue";

const props = defineProps<{ username: string; year: number; mode: "overview" | "story" }>();

const modes = [
  { id: "overview", label: "overview", suffix: "" },
  { id: "story", label: "story", suffix: "/story" },
] as const;
</script>

<template>
  <nav class="flex w-fit rounded-md border border-border p-0.5" aria-label="wrapped mode">
    <Link
      v-for="item in modes"
      :key="item.id"
      :href="`/u/${props.username}/${props.year}${item.suffix}`"
      class="rounded px-3 py-1 text-sm font-mono transition-colors"
      :class="item.id === props.mode ? 'bg-accent/15 text-accent' : 'text-fg-muted hover:text-fg'"
      :aria-current="item.id === props.mode ? 'page' : undefined"
    >
      {{ item.label }}
    </Link>
  </nav>
</template>
