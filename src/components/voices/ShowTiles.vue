<script setup lang="ts">
import { computed } from "vue";
import TileGrid from "@/components/media/TileGrid.vue";
import type { ShowTile as Tile } from "@/read-models/show-tiles";
import ShowTile from "./ShowTile.vue";

const props = defineProps<{ shows: readonly Tile[] }>();

// With an odd count the first show takes a whole row, so the last one has a neighbour.
const isOdd = computed(() => props.shows.length % 2 === 1);
</script>

<template>
  <TileGrid :columns="2">
    <li
      v-for="(show, index) in shows"
      :key="show.slug"
      :class="{ 'whole-row': isOdd && index === 0 }"
    >
      <ShowTile :show="show" :wide="isOdd && index === 0" />
    </li>
  </TileGrid>
</template>

<style scoped>
.whole-row {
  grid-column: 1 / -1;
}
</style>
