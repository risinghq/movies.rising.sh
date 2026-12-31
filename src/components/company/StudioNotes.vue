<script setup lang="ts">
import StillTile from "@/components/media/StillTile.vue";
import TileGrid from "@/components/media/TileGrid.vue";
import type { StudioTile } from "@/read-models/studios";

/** What we think of a studio, and the titles to start with. */
defineProps<{ studio: StudioTile }>();
</script>

<template>
  <section class="notes">
    <div class="words">
      <p class="line">{{ studio.line }}</p>
      <p class="about">{{ studio.about }}</p>
    </div>
    <TileGrid v-if="studio.proof.length" :columns="3" aria-label="where to start">
      <li v-for="title in studio.proof" :key="title.slug">
        <StillTile
          :href="`/media/${title.slug}`"
          :name="title.title"
          :films="[title]"
          sizes="(width >= 64rem) 23rem, (width >= 40rem) 50vw, 100vw"
        >
          <span class="note">{{ title.note }}</span>
        </StillTile>
      </li>
    </TileGrid>
  </section>
</template>

<style scoped>
.notes {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.words {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-inline-size: 40rem;
  text-wrap: pretty;
}

.line {
  font-family: var(--font-sans, sans-serif);
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1.35;
}

.about {
  color: var(--fg-muted);
  font-size: 0.875rem;
  line-height: 1.6;
}

.note {
  color: var(--fg-muted);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
  line-height: 1.4;
  text-wrap: pretty;
}
</style>
