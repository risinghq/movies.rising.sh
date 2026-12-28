<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./people.server";
import PageSection from "@/components/ui/PageSection.vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import Empty from "@/components/wrapped/Empty.vue";
import WrappedLocked from "@/components/wrapped/WrappedLocked.vue";
import YearBar from "@/components/wrapped/YearBar.vue";
import YearPeople from "@/components/wrapped/YearPeople.vue";

const props = defineProps<Props>();

const groups = computed(() => {
  if (!props.wrapped) return [];
  const { topActors, topDirectors, topCrew } = props.wrapped;
  return [
    { title: "on screen", people: topActors },
    { title: "directors and creators", people: topDirectors },
    { title: "crew", people: topCrew },
  ].filter(({ people }) => people.length > 0);
});
</script>

<template>
  <main class="page-shell">
    <YearBar :profile="profile" :years="recapYears" :year="year" />

    <WrappedLocked
      v-if="recapAccess === 'locked'"
      :year="year"
      :display-name="profile.displayName"
    />
    <Empty v-else-if="groups.length === 0" :year="year" />
    <template v-else>
      <div class="flex flex-col items-start gap-1">
        <PageTitle>the people of {{ year }}</PageTitle>
        <a
          :href="`/u/${profile.username}/${year}`"
          class="inline-flex min-h-11 items-center rounded font-mono text-sm quiet-link"
        >
          back to the year
        </a>
      </div>
      <PageSection v-for="{ title, people } in groups" :key="title" :title="title">
        <YearPeople :people="people" />
      </PageSection>
    </template>
  </main>
</template>
