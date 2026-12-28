<script setup lang="ts" generic="T extends { key: string }">
import { computed } from "vue";
import ShowAll from "@/components/ui/ShowAll.vue";

const props = defineProps<{ label: string; items: T[] }>();

/** One line of columns, which is longer on a wider screen. */
const COLUMNS = { phone: 3, tablet: 5, desk: 7 };

const isFolded = computed(() => props.items.length > COLUMNS.phone);

const fitsClass = computed(() => {
  const count = props.items.length;
  if (count > COLUMNS.desk) return "";
  return count > COLUMNS.tablet ? "lg:hidden" : "sm:hidden";
});
</script>

<template>
  <!-- From sm the columns have fixed widths: w-fit ends the button with the grid. -->
  <div class="favorites flex flex-col gap-3 sm:w-fit" :data-folded="isFolded ? '' : null">
    <div class="flex items-center justify-between gap-3 min-h-11 sm:min-h-8 -my-2.5 sm:-my-1">
      <h3 class="text-xs font-mono text-fg-subtle">{{ label }} · {{ items.length }}</h3>
      <ShowAll v-if="isFolded" class="font-mono" :class="fitsClass" :count="items.length" />
    </div>
    <ul
      class="grid grid-cols-3 gap-x-3 gap-y-4 sm:(grid-cols-[repeat(5,6.25rem)] gap-x-4 gap-y-5) lg:(grid-cols-[repeat(7,7.5rem)] gap-x-5)"
    >
      <li
        v-for="(item, index) in items"
        :key="item.key"
        :data-rest="index < COLUMNS.phone ? null : ''"
      >
        <slot :item="item" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
@media (width >= 40rem) {
  .favorites li:nth-child(-n + 5) {
    display: list-item;
  }
}

@media (width >= 64rem) {
  .favorites li:nth-child(-n + 7) {
    display: list-item;
  }
}
</style>
