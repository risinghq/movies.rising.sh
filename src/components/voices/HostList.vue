<script setup lang="ts">
import { Link } from "@void/vue";
import type { Speaker } from "@/domain/voices/quotes";

defineProps<{ hosts: readonly Speaker[]; label: string }>();
</script>

<template>
  <ul :aria-label="label" class="flex flex-wrap gap-x-5 gap-y-2">
    <li v-for="host in hosts" :key="host.name">
      <Link
        :href="host.href"
        class="flex min-h-11 items-center gap-2 rounded text-xs quiet-link sm:min-h-0"
      >
        <img
          :src="host.face"
          alt=""
          width="32"
          height="32"
          class="size-8 rounded-full object-cover object-top"
        />
        {{ host.name }}
      </Link>
    </li>
  </ul>
</template>
