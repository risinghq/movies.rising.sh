<script setup lang="ts">
import { computed } from "vue";
import StillTile from "@/components/media/StillTile.vue";
import type { CraftTile } from "@/read-models/crafts";
import { craftPath } from "@/shared/crafts";
import { creditLine } from "@/shared/credit-line";

/** A craft, shown by a film and the people who did it there. */
const props = defineProps<{ craft: CraftTile }>();

const credit = computed(() => creditLine(props.craft.people));
</script>

<template>
  <StillTile
    :href="craftPath(craft.slug)"
    :films="craft.film ? [craft.film] : []"
    sizes="(width >= 64rem) 17rem, (width >= 40rem) 50vw, 100vw"
    class="craft"
  >
    <span class="name">{{ craft.name }}</span>
    <span v-if="craft.film && credit" class="credit">
      {{ credit }}
      <span class="film">{{ craft.film.title }}</span>
    </span>
  </StillTile>
</template>

<style scoped>
.name {
  font-size: 1.125rem;
  font-weight: 500;
  line-height: 1.25;
  transition: color 150ms ease-out;
}

.credit {
  color: var(--fg-muted);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
  line-height: 1.4;
}

.film {
  display: block;
  overflow: hidden;
  color: var(--fg-subtle);
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .craft:hover .name {
    color: var(--accent);
  }
}

@media (width >= 64rem) {
  .craft {
    --tile-ratio: 4 / 3;
  }
}
</style>
