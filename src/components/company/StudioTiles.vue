<script setup lang="ts">
import TileGrid from "@/components/media/TileGrid.vue";
import type { StudioTile as Tile } from "@/read-models/studios";
import StudioTile from "./StudioTile.vue";

defineProps<{ studios: readonly Tile[] }>();
</script>

<template>
  <TileGrid :columns="4">
    <li v-for="studio in studios" :key="studio.tmdbId">
      <StudioTile :studio="studio" />
    </li>
  </TileGrid>
</template>
