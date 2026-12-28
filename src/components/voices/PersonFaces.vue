<script setup lang="ts">
import type { Speaker } from "@/domain/voices/people";
import PersonFace from "./PersonFace.vue";

defineProps<{ people: readonly Speaker[]; label: string }>();
</script>

<template>
  <ul :aria-label="label" class="flex flex-wrap gap-2">
    <li v-for="person in people" :key="person.href">
      <a
        :href="person.href"
        :aria-label="person.name"
        :title="person.name"
        class="block rounded-full transition-opacity hover:opacity-75 focus-ring"
      >
        <PersonFace :person="person" :size="40" />
      </a>
    </li>
  </ul>
</template>
