<script setup lang="ts">
import type { Props } from "./story.server";
import Empty from "@/components/wrapped/Empty.vue";
import YearBar from "@/components/wrapped/YearBar.vue";
import Story from "@/islands/Story.vue";
import { Island } from "@/pages-runtime/Island";
import WrappedLocked from "@/components/wrapped/WrappedLocked.vue";

const props = defineProps<Props>();
</script>

<template>
  <Island
    :of="Story"
    wake="load"
    v-if="props.recapAccess !== 'locked' && props.wrapped && props.wrapped.totalWatchCount > 0"
    :wrapped="props.wrapped"
    :display-name="props.profile.displayName"
    :overview-href="`/u/${props.profile.username}/${props.year}`"
    :share-url="
      props.profile.visibility === 'public'
        ? `https://movies.rising.sh/u/${props.profile.username}/${props.year}`
        : null
    "
    :share-footer="`movies.rising.sh · ${props.profile.displayName} · ${props.year}`"
  />
  <main v-else class="page-shell">
    <YearBar :profile="props.profile" :years="props.recapYears" :year="props.year" />

    <WrappedLocked
      v-if="props.recapAccess === 'locked'"
      :year="props.year"
      :display-name="props.profile.displayName"
    />
    <Empty v-else-if="props.wrapped" :year="props.year" />
  </main>
</template>
