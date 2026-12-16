<script setup lang="ts">
import type { Props } from "./[year].server";
import WrappedBar from "@/components/wrapped/WrappedBar.vue";
import WrappedBody from "@/components/wrapped/WrappedBody.vue";
import WrappedLocked from "@/components/wrapped/WrappedLocked.vue";

const props = defineProps<Props>();
const ratingSystem = "score100" as const;
</script>

<template>
  <main class="container flex flex-col gap-10 py-8 sm:py-12">
    <WrappedBar
      :profile="props.profile"
      :years="props.recapYears"
      :year="props.year"
      mode="overview"
    />

    <WrappedLocked
      v-if="props.recapAccess === 'locked'"
      :year="props.year"
      :display-name="props.profile.displayName"
    />
    <WrappedBody
      v-else-if="props.wrapped"
      :wrapped="props.wrapped"
      :rating-system="ratingSystem"
      :username="props.profile.username"
    />
  </main>
</template>
