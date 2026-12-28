<script setup lang="ts">
import PosterCard from "@/components/media/PosterCard.vue";
import PageSection from "@/components/ui/PageSection.vue";
import type { ProfileCardModel } from "@/domain/profile-card";
import FavoritePersonTile from "./FavoritePersonTile.vue";
import FavoritesGrid from "./FavoritesGrid.vue";

/** The people, and the titles that the hero has no place for. */
defineProps<{
  titles: ProfileCardModel["favorites"]["media"];
  people: ProfileCardModel["favorites"]["people"];
}>();
</script>

<template>
  <PageSection v-if="people.length" title="favorite people">
    <FavoritesGrid v-slot="{ item }" :items="people">
      <FavoritePersonTile :name="item.name" :slug="item.slug" :profile-path="item.profilePath" />
    </FavoritesGrid>
  </PageSection>

  <PageSection v-if="titles.length" title="more favorites">
    <FavoritesGrid v-slot="{ item }" :items="titles">
      <PosterCard
        :title="item.media.title"
        :slug="item.media.slug"
        :poster-path="item.media.posterPath"
      />
    </FavoritesGrid>
  </PageSection>
</template>
