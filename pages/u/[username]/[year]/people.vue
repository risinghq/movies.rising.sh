<script setup lang="ts">
import { Link } from "@void/vue";
import type { Props } from "./people.server";
import PageHeader from "@/components/ui/PageHeader.vue";
import WrappedBar from "@/components/wrapped/WrappedBar.vue";
import People from "@/components/wrapped/People.vue";
import WrappedLocked from "@/components/wrapped/WrappedLocked.vue";

const props = defineProps<Props>();
</script>

<template>
  <main class="page-shell">
    <WrappedBar :profile="props.profile" :years="props.recapYears" :year="props.year" />

    <WrappedLocked
      v-if="props.recapAccess === 'locked'"
      :year="props.year"
      :display-name="props.profile.displayName"
    />
    <template v-else-if="props.wrapped">
      <div class="flex flex-col gap-2">
        <Link
          :href="`/u/${props.profile.username}/${props.year}`"
          class="self-start rounded font-mono text-xs quiet-link"
        >
          {{ props.year }} wrapped
        </Link>
        <PageHeader :title="`the people of ${props.year}`">
          ranked by the watch time of the titles they worked on.
        </PageHeader>
      </div>
      <People
        :actors="props.wrapped.topActors"
        :directors="props.wrapped.topDirectors"
        :crew="props.wrapped.topCrew"
      />
    </template>
  </main>
</template>
