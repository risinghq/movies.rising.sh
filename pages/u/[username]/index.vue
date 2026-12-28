<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./index.server";
import FavoritePosters from "@/components/profile/FavoritePosters.vue";
import InsightsDashboard from "@/components/insights/Dashboard.vue";
import ProfileActivityHeatmap from "@/components/profile/ProfileActivityHeatmap.vue";
import ProfileDiary from "@/components/profile/ProfileDiary.vue";
import ProfileFavorites from "@/components/profile/ProfileFavorites.vue";
import ProfileHero from "@/components/profile/ProfileHero.vue";
import ProfileOwnerControls from "@/components/profile/ProfileOwnerControls.vue";
import ProfileYears from "@/components/profile/ProfileYears.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import PageSection from "@/components/ui/PageSection.vue";

const props = defineProps<Props>();

/** The favorites that lie on the hero. */
const HERO_FAVORITES = 4;

const favorites = computed(() => props.card.favorites);
const activity = computed(() => props.card.activity);
const activeThisYear = computed(() => activity.value.calendar.some((day) => day.count > 0));
</script>

<template>
  <main class="flex-1 pb-16">
    <ProfileHero :card="card" :cover="cover">
      <template v-if="viewer.owner" #controls>
        <ProfileOwnerControls :is-private="isPrivate" />
      </template>
      <FavoritePosters :titles="favorites.media.slice(0, HERO_FAVORITES)" :owner="viewer.owner" />
    </ProfileHero>

    <div class="container mt-14 flex flex-col gap-14 sm:(mt-20 gap-20)">
      <ProfileYears
        v-if="activity.diary.length"
        :username="card.identity.username"
        :years="recapYears"
      />

      <PageSection v-if="activity.diary.length" title="diary">
        <ProfileDiary :months="activity.diary" />
      </PageSection>
      <EmptyState v-else icon="i-lucide:film" title="no watches yet">
        <template v-if="viewer.owner" #default>
          log a film or an episode, and it shows here.
        </template>
      </EmptyState>

      <PageSection v-if="activeThisYear" title="the last year, day by day">
        <ProfileActivityHeatmap :days="activity.calendar" />
      </PageSection>

      <ProfileFavorites
        :titles="favorites.media.slice(HERO_FAVORITES)"
        :people="favorites.people"
      />

      <InsightsDashboard v-if="insights" :insights="insights" />
    </div>
  </main>
</template>
