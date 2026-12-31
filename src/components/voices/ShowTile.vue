<script setup lang="ts">
import { computed } from "vue";
import StillTile from "@/components/media/StillTile.vue";
import type { ShowTile } from "@/read-models/show-tiles";
import { countText } from "@/shared/voices";
import PersonFace from "./PersonFace.vue";

/** A show, on stills of the films it came to last. */
const props = defineProps<{ show: ShowTile }>();

const counts = computed(() => {
  const { titleCount, postCount } = props.show;
  return `${countText(titleCount, "title")} in ${countText(postCount, "episode")}`;
});
</script>

<template>
  <StillTile
    :href="`/voices/${show.slug}`"
    :films="show.films"
    sizes="(width >= 64rem) 36rem, (width >= 40rem) 50vw, 100vw"
    class="show"
  >
    <span v-if="show.hosts.length" class="hosts" aria-hidden="true">
      <PersonFace v-for="host in show.hosts" :key="host.href" :person="host" :size="40" />
    </span>
    <span class="name">{{ show.name }}</span>
    <span class="about">{{ show.about }}</span>
    <span class="counts">{{ counts }}</span>
  </StillTile>
</template>

<style scoped>
.show {
  --tile-ratio: 4 / 3;
}

.hosts {
  display: flex;
  margin-block-end: 0.5rem;
}

.hosts > * {
  outline: 2px solid var(--bg-elevated);
}

.hosts > :not(:first-child) {
  margin-inline-start: -0.5rem;
}

.name {
  font-size: 1.375rem;
  font-weight: 500;
  line-height: 1.25;
  transition: color 150ms ease-out;
}

.about {
  max-inline-size: 26rem;
  color: var(--fg-muted);
  font-size: 0.875rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.counts {
  color: var(--fg-subtle);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
}

@media (hover: hover) and (pointer: fine) {
  .show:hover .name {
    color: var(--accent);
  }
}

@media (width >= 64rem) {
  .show {
    --tile-ratio: 16 / 9;
  }
}
</style>
