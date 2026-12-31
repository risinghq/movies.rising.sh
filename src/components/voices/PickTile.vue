<script setup lang="ts">
import StillTile from "@/components/media/StillTile.vue";
import type { PickTile } from "@/read-models/pick-tiles";
import PersonFace from "./PersonFace.vue";

/** Someone of film, on stills of the films they chose. */
defineProps<{ pick: PickTile }>();
</script>

<template>
  <StillTile
    :href="`/voices/${pick.slug}`"
    :name="pick.name"
    :films="pick.films"
    sizes="(width >= 64rem) 23rem, (width >= 40rem) 50vw, 100vw"
    class="pick"
  >
    <template #faces>
      <span class="faces" aria-hidden="true">
        <PersonFace v-for="person in pick.people" :key="person.href" :person="person" :size="56" />
      </span>
    </template>
    <span class="films">{{ pick.films.map((film) => film.title).join(", ") }}</span>
  </StillTile>
</template>

<style scoped>
.pick {
  --tile-ratio: 4 / 3;
}

.faces {
  display: flex;
  margin-block-end: 0.5rem;
}

.faces > * {
  outline: 2px solid var(--bg-elevated);
}

.faces > :not(:first-child) {
  margin-inline-start: -0.75rem;
}

.films {
  display: -webkit-box;
  overflow: hidden;
  color: var(--fg-muted);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
</style>
