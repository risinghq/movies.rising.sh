<script setup lang="ts">
import type { Props } from "./story.server";
import ProfileHeader from "@/components/identity/ProfileHeader.vue";
import Empty from "@/components/wrapped/Empty.vue";
import ModeSwitch from "@/components/wrapped/ModeSwitch.vue";
import Story from "@/components/wrapped/Story.vue";
import WrappedLocked from "@/components/wrapped/WrappedLocked.vue";

const props = defineProps<Props>();
</script>

<template>
  <Story
    v-if="props.recapAccess !== 'locked' && props.wrapped && props.wrapped.totalWatchCount > 0"
    :wrapped="props.wrapped"
    :overview-href="`/u/${props.profile.username}/${props.year}`"
    :share-url="
      props.profile.visibility === 'public'
        ? `https://movies.rising.sh/u/${props.profile.username}/${props.year}`
        : null
    "
    :share-footer="`movies.rising.sh · ${props.profile.displayName} · ${props.year}`"
  />
  <main v-else class="container flex flex-col gap-8 py-8 sm:py-12">
    <ProfileHeader :identity="props.profile" />

    <ModeSwitch :username="props.profile.username" :year="props.year" mode="story" />

    <WrappedLocked
      v-if="props.recapAccess === 'locked'"
      :year="props.year"
      :display-name="props.profile.displayName"
    />
    <Empty v-else-if="props.wrapped" :year="props.year" />
  </main>
</template>
