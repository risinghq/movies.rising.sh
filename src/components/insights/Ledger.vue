<script setup lang="ts">
import type { Ledger } from "@/domain/insights/mirror";
import PosterCard from "@/components/media/PosterCard.vue";
import PageSection from "@/components/ui/PageSection.vue";
import { countText } from "@/shared/voices";

defineProps<{ ledger: Ledger }>();
</script>

<template>
  <PageSection v-if="ledger.ghosted.length" title="shows you drifted away from">
    <ul class="shows">
      <li v-for="show in ledger.ghosted" :key="show.mediaId">
        <PosterCard
          :title="show.title"
          :subtitle="`seen ${show.watchedEpisodeCount} of ${show.airedEpisodeCount}`"
          :slug="show.slug"
          :poster-path="show.posterPath"
        />
      </li>
    </ul>
    <p v-if="ledger.droppedCount" class="font-mono text-sm text-fg-muted">
      you dropped {{ countText(ledger.droppedCount, "title") }} on purpose.
    </p>
  </PageSection>
</template>

<style scoped>
.shows {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.25rem 0.75rem;
}

@media (width >= 48rem) {
  .shows {
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 1.5rem 1rem;
  }
}
</style>
