<script setup lang="ts">
import StillTile from "@/components/media/StillTile.vue";
import type { StudioTile } from "@/read-models/studios";
import { companySlug } from "@/shared/company";

/** A studio and how to know its work, on stills of the titles that show it. */
defineProps<{ studio: StudioTile }>();
</script>

<template>
  <StillTile
    :href="`/company/${companySlug('company', studio.tmdbId)}`"
    :name="studio.name"
    :films="studio.proof"
    sizes="(width >= 64rem) 17rem, (width >= 40rem) 50vw, 100vw"
    class="studio"
  >
    <span class="line">{{ studio.line }}</span>
  </StillTile>
</template>

<style scoped>
.line {
  color: var(--fg-muted);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
  line-height: 1.4;
  text-wrap: pretty;
}

@media (width >= 64rem) {
  .studio {
    --tile-ratio: 4 / 3;
  }
}
</style>
