<script setup lang="ts">
import type { Speaker } from "@/domain/voices/people";
import PersonFace from "./PersonFace.vue";

defineProps<{ people: readonly Speaker[]; label: string }>();
</script>

<template>
  <ul :aria-label="label" class="flex flex-wrap gap-x-5 gap-y-2">
    <li v-for="person in people" :key="person.href">
      <a
        :href="person.href"
        class="flex min-h-11 items-center gap-2 rounded text-xs quiet-link sm:min-h-0"
      >
        <PersonFace :person="person" :size="32" />
        {{ person.name }}
      </a>
    </li>
  </ul>
</template>
