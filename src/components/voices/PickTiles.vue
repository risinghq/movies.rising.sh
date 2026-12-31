<script setup lang="ts">
import TileGrid from "@/components/media/TileGrid.vue";
import type { PickTile as Tile } from "@/read-models/pick-tiles";
import PickTile from "./PickTile.vue";

defineProps<{ picks: readonly Tile[] }>();
</script>

<template>
  <TileGrid :columns="3">
    <li v-for="pick in picks" :key="pick.slug">
      <PickTile :pick="pick" />
    </li>
  </TileGrid>
</template>
