<script setup lang="ts">
import TileGrid from "@/components/media/TileGrid.vue";
import type { ShowTile as Tile } from "@/read-models/show-tiles";
import ShowTile from "./ShowTile.vue";

defineProps<{ shows: readonly Tile[] }>();
</script>

<template>
  <TileGrid :columns="2">
    <li v-for="show in shows" :key="show.slug">
      <ShowTile :show="show" />
    </li>
  </TileGrid>
</template>
