<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./[year].server";
import Empty from "@/components/wrapped/Empty.vue";
import WrappedLocked from "@/components/wrapped/WrappedLocked.vue";
import YearBar from "@/components/wrapped/YearBar.vue";
import YearBody from "@/components/wrapped/YearBody.vue";
import YearHero from "@/components/wrapped/YearHero.vue";

const props = defineProps<Props>();

const path = computed(() => `/u/${props.profile.username}/${props.year}`);
</script>

<template>
  <main v-if="wrapped && wrapped.totalWatchCount > 0" class="flex-1 pb-16">
    <YearHero :wrapped="wrapped" :display-name="profile.displayName" :story-href="`${path}/story`">
      <YearBar :profile="profile" :years="recapYears" :year="year" />
    </YearHero>
    <div class="container mt-14 flex flex-col gap-14 sm:(mt-20 gap-20)">
      <YearBody :wrapped="wrapped" :people-href="`${path}/people`" />
    </div>
  </main>

  <main v-else class="page-shell">
    <YearBar :profile="profile" :years="recapYears" :year="year" />
    <WrappedLocked
      v-if="recapAccess === 'locked'"
      :year="year"
      :display-name="profile.displayName"
    />
    <Empty v-else :year="year" />
  </main>
</template>
