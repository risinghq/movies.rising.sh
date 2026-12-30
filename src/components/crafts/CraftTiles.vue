<script setup lang="ts">
import type { CraftTile as Tile } from "@/read-models/crafts";
import CraftTile from "./CraftTile.vue";

defineProps<{ crafts: readonly Tile[] }>();
</script>

<template>
  <ul class="tiles">
    <li v-for="craft in crafts" :key="craft.slug">
      <CraftTile :craft="craft" />
    </li>
  </ul>
</template>

<style scoped>
.tiles {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
}

@media (width >= 40rem) {
  .tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }
}

@media (width >= 64rem) {
  .tiles {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
