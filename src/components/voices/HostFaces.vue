<script setup lang="ts">
import type { Speaker } from "@/domain/voices/people";
import PersonFace from "./PersonFace.vue";

/** The people who make a show, by the names they call each other. */
defineProps<{ hosts: readonly Speaker[] }>();

const firstName = (name: string) => name.split(" ")[0];
</script>

<template>
  <ul aria-label="hosts" class="hosts">
    <li v-for="host in hosts" :key="host.href">
      <a :href="host.href" :aria-label="host.name" :title="host.name" class="host focus-ring">
        <PersonFace :person="host" :size="48" />
        {{ firstName(host.name) }}
      </a>
    </li>
  </ul>
</template>

<style scoped>
.hosts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
}

.host {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  inline-size: 3rem;
  border-radius: 0.375rem;
  color: var(--fg-muted);
  font-size: 0.75rem;
  transition: color 150ms ease-out;
}

@media (width >= 48rem) {
  .hosts {
    gap: 1.25rem;
  }
}

@media (hover: hover) and (pointer: fine) {
  .host:hover {
    color: var(--fg);
  }
}
</style>
