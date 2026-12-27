<script setup lang="ts">
import { Link } from "@void/vue";
import type { Speaker } from "@/domain/voices/people";
import PersonFace from "./PersonFace.vue";

defineProps<{ people: readonly Speaker[]; label: string }>();
</script>

<template>
  <ul :aria-label="label" class="flex flex-wrap gap-2">
    <li v-for="person in people" :key="person.href">
      <Link
        :href="person.href"
        :aria-label="person.name"
        :title="person.name"
        class="block rounded-full transition-opacity hover:opacity-75 focus-ring"
      >
        <PersonFace :person="person" :size="40" />
      </Link>
    </li>
  </ul>
</template>
