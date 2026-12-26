<script setup lang="ts">
import { computed } from "vue";
import PosterCard from "@/components/media/PosterCard.vue";
import PageSection from "@/components/ui/PageSection.vue";
import FavoritesRow from "./FavoritesRow.vue";
import FavoritePersonTile from "./FavoritePersonTile.vue";
import type { ProfileCardModel } from "@/domain/profile-card";

const props = defineProps<{ favorites: ProfileCardModel["favorites"]; owner: boolean }>();

const titles = computed(() =>
  props.favorites.media.map((fav) => ({ key: fav.mediaId, ...fav.media })),
);
const people = computed(() =>
  props.favorites.people.map((person) => ({ key: person.personId, ...person })),
);
const hasFavorites = computed(() => titles.value.length > 0 || people.value.length > 0);
</script>

<template>
  <!-- A visitor sees only what is there. The owner also learns how to fill it. -->
  <PageSection v-if="hasFavorites || props.owner" title="favorites">
    <div v-if="hasFavorites" class="flex flex-col gap-6">
      <FavoritesRow v-if="titles.length > 0" v-slot="{ item }" label="titles" :items="titles">
        <PosterCard :title="item.title" :slug="item.slug" :poster-path="item.posterPath" />
      </FavoritesRow>
      <FavoritesRow v-if="people.length > 0" v-slot="{ item }" label="people" :items="people">
        <FavoritePersonTile :name="item.name" :slug="item.slug" :profile-path="item.profilePath" />
      </FavoritesRow>
    </div>
    <p v-else class="panel-empty">tap the heart on a film, a show or a person to keep it here.</p>
  </PageSection>
</template>
