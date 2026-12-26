<script setup lang="ts">
import { computed } from "vue";
import type { ProfileCardModel } from "@/domain/profile-card";
import ProfileHeader from "@/components/identity/ProfileHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import PageSection from "@/components/ui/PageSection.vue";
import ProfileStatStrip from "./ProfileStatStrip.vue";
import ProfileFavorites from "./ProfileFavorites.vue";
import ProfileActivityHeatmap from "./ProfileActivityHeatmap.vue";
import ProfileActivityFeed from "./ProfileActivityFeed.vue";

const props = defineProps<{ card: ProfileCardModel; owner: boolean }>();

const activity = computed(() => props.card.activity);
const activeThisYear = computed(() => activity.value.calendar.some((day) => day.count > 0));
const hasRecent = computed(() => activity.value.recent.length > 0);
</script>

<template>
  <div class="flex flex-col gap-10">
    <ProfileHeader :identity="props.card.identity">
      <template #meta>
        <ProfileStatStrip :stats="props.card.stats" :average-score="props.card.averageScore" />
      </template>
      <template #aside>
        <slot name="header-aside" />
      </template>
    </ProfileHeader>

    <ProfileFavorites :favorites="props.card.favorites" :owner="props.owner" />

    <PageSection v-if="activeThisYear" title="activity" hint="the last 365 days">
      <ProfileActivityHeatmap :days="activity.calendar" />
    </PageSection>

    <PageSection v-if="hasRecent" title="recent watches">
      <ProfileActivityFeed :items="activity.recent" />
    </PageSection>

    <EmptyState v-if="!activeThisYear && !hasRecent" icon="i-lucide:film" title="no watches yet">
      <template v-if="props.owner" #default>log a film or an episode, and it shows here.</template>
    </EmptyState>
  </div>
</template>
