<script setup lang="ts">
import type { ShowTile as Tile } from "@/read-models/show-tiles";
import ShowTile from "./ShowTile.vue";

defineProps<{ shows: readonly Tile[] }>();
</script>

<template>
  <ul class="tiles">
    <li v-for="show in shows" :key="show.slug">
      <ShowTile :show="show" />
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
</style>
