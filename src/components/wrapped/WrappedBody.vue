<script setup lang="ts">
import type { WrappedSummary } from "@/domain/insights/wrapped";
import type { RatingSystem } from "@/domain/rating";
import Empty from "./Empty.vue";
import Hero from "./Hero.vue";
import TopTitles from "./TopTitles.vue";
import Shape from "./Shape.vue";
import MostTime from "./MostTime.vue";
import People from "./People.vue";
import Distribution from "./Distribution.vue";

const props = defineProps<{
  wrapped: WrappedSummary;
  ratingSystem: RatingSystem;
  userName: string;
  username: string;
}>();
</script>

<template>
  <div class="flex flex-col gap-12">
    <Empty v-if="props.wrapped.totalWatchCount === 0" :year="props.wrapped.year" />

    <template v-else>
      <Hero :wrapped="props.wrapped" :user-name="props.userName" />
      <TopTitles
        v-if="props.wrapped.favorites.length > 0"
        :titles="props.wrapped.favorites"
        :rating-system="props.ratingSystem"
      />
      <MostTime :titles="props.wrapped.topTitles" :rating-system="props.ratingSystem" />
      <Shape :shape="props.wrapped.shape" />
      <People
        :actors="props.wrapped.topActors"
        :directors="props.wrapped.topDirectors"
        :crew="props.wrapped.topCrew"
        :all-href="`/u/${props.username}/${props.wrapped.year}/people`"
      />
      <Distribution :genres="props.wrapped.topGenres" :formats="props.wrapped.formatBreakdown" />
    </template>
  </div>
</template>
