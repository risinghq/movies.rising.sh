<script setup lang="ts">
import { Link } from "@void/vue";
import type { Speaker } from "@/domain/voices/quotes";

defineProps<{ hosts: readonly Speaker[] }>();
</script>

<template>
  <ul aria-label="hosts" class="flex flex-wrap gap-2">
    <li v-for="host in hosts" :key="host.name">
      <Link
        :href="host.href"
        :aria-label="host.name"
        :title="host.name"
        class="block rounded-full transition-opacity hover:opacity-75 focus-ring"
      >
        <img
          :src="host.face"
          alt=""
          width="40"
          height="40"
          loading="lazy"
          class="size-10 rounded-full object-cover object-top"
        />
      </Link>
    </li>
  </ul>
</template>
