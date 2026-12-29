<script setup lang="ts">
import { computed } from "vue";
import { tmdbImage } from "@/shared/tmdb-image";
import type { WatchService } from "@/shared/watch-options";

const props = defineProps<{ services: WatchService[] }>();

const SHOWN = 4;

const shown = computed(() => props.services.slice(0, SHOWN));
const more = computed(() => props.services.length - shown.value.length);
</script>

<template>
  <ul class="services">
    <li v-for="service in shown" :key="service.name" class="service">
      <img
        v-if="service.logoPath"
        :src="tmdbImage(service.logoPath, 'w92')"
        alt=""
        width="24"
        height="24"
        loading="lazy"
        decoding="async"
        class="logo"
      />
      {{ service.name }}
    </li>
    <li v-if="more > 0" class="more">and {{ more }} more</li>
  </ul>
</template>

<style scoped>
.services {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}

.service {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

.logo {
  flex: none;
  inline-size: 1.5rem;
  block-size: 1.5rem;
  border-radius: 0.375rem;
}

.more {
  color: var(--fg-subtle);
}
</style>
