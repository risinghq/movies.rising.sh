<script setup lang="ts">
import { Link } from "@void/vue";
import type { WrappedSummary } from "@/domain/insights/wrapped";
import type { RatingSystem } from "@/domain/rating";
import PageSection from "@/components/ui/PageSection.vue";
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
  username: string;
}>();
</script>

<template>
  <Empty v-if="props.wrapped.totalWatchCount === 0" :year="props.wrapped.year" />

  <div v-else class="flex flex-col gap-14">
    <Hero :wrapped="props.wrapped" />
    <TopTitles
      v-if="props.wrapped.favorites.length > 0"
      :titles="props.wrapped.favorites"
      :rating-system="props.ratingSystem"
    />
    <MostTime :titles="props.wrapped.topTitles" :rating-system="props.ratingSystem" />
    <Shape :shape="props.wrapped.shape" />
    <PageSection
      title="the people behind your year"
      hint="ranked by the watch time of the titles they worked on."
    >
      <template #aside>
        <Link :href="`/u/${props.username}/${props.wrapped.year}/people`" class="accent-link">
          see everyone
        </Link>
      </template>
      <People
        :actors="props.wrapped.topActors"
        :directors="props.wrapped.topDirectors"
        :crew="props.wrapped.topCrew"
      />
    </PageSection>
    <Distribution :genres="props.wrapped.topGenres" :formats="props.wrapped.formatBreakdown" />
  </div>
</template>
