<script setup lang="ts">
import { Link } from "@void/vue";
import type { Props } from "./people.server";
import WrappedBar from "@/components/wrapped/WrappedBar.vue";
import People from "@/components/wrapped/People.vue";
import WrappedLocked from "@/components/wrapped/WrappedLocked.vue";

const props = defineProps<Props>();
</script>

<template>
  <main class="container flex flex-col gap-10 py-8 sm:py-12">
    <WrappedBar :profile="props.profile" :years="props.recapYears" :year="props.year" />

    <Link
      :href="`/u/${props.profile.username}/${props.year}`"
      class="w-fit text-sm font-mono text-fg-muted transition-colors hover:text-accent"
    >
      ← {{ props.year }} wrapped
    </Link>

    <WrappedLocked
      v-if="props.recapAccess === 'locked'"
      :year="props.year"
      :display-name="props.profile.displayName"
    />
    <People
      v-else-if="props.wrapped"
      :actors="props.wrapped.topActors"
      :directors="props.wrapped.topDirectors"
      :crew="props.wrapped.topCrew"
    />
  </main>
</template>
