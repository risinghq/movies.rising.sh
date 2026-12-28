<script setup lang="ts" generic="T">
import ShowAll from "@/components/ui/ShowAll.vue";

defineProps<{ items: readonly T[] }>();

/** Two full rows on a desk, and four on a phone. */
const SHOWN = 16;
</script>

<template>
  <div class="flex flex-col gap-3" :data-folded="items.length > SHOWN ? '' : null">
    <ul class="tiles">
      <li v-for="(item, index) in items" :key="index" :data-rest="index < SHOWN ? null : ''">
        <slot :item="item" />
      </li>
    </ul>
    <ShowAll v-if="items.length > SHOWN" class="font-mono" :count="items.length" />
  </div>
</template>

<style scoped>
.tiles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.25rem 0.75rem;
}

@media (width >= 48rem) {
  .tiles {
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 1.5rem 1rem;
  }
}
</style>
