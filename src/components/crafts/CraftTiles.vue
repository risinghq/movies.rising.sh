<script setup lang="ts">
import TileGrid from "@/components/media/TileGrid.vue";
import type { CraftTile as Tile } from "@/read-models/crafts";
import CraftTile from "./CraftTile.vue";

defineProps<{ crafts: readonly Tile[] }>();
</script>

<template>
  <TileGrid :columns="4">
    <li v-for="craft in crafts" :key="craft.slug">
      <CraftTile :craft="craft" />
    </li>
  </TileGrid>
</template>
