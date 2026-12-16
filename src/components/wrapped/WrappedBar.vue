<script setup lang="ts">
import { Link } from "@void/vue";
import Avatar from "@/components/identity/Avatar.vue";
import type { AvatarColor } from "@/shared/types/identity";
import type { RecapYear } from "@/domain/recaps";
import ModeSwitch from "./ModeSwitch.vue";
import YearNav from "./YearNav.vue";

const props = defineProps<{
  profile: {
    displayName: string;
    username: string;
    avatarEmoji: string | null;
    avatarColor: AvatarColor | null;
  };
  years: RecapYear[];
  year: number;
  mode?: "overview" | "story";
}>();
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
    <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
      <Link
        :href="`/u/${props.profile.username}`"
        class="group flex items-center gap-2.5 font-mono text-sm text-fg transition-colors hover:text-accent"
        :aria-label="`${props.profile.displayName}'s profile`"
      >
        <Avatar
          :emoji="props.profile.avatarEmoji"
          :color="props.profile.avatarColor"
          :name="props.profile.displayName"
          :size="28"
        />
        <span class="font-bold">{{ props.profile.displayName }}</span>
      </Link>
      <span class="hidden h-4 w-px bg-border sm:block" aria-hidden="true" />
      <YearNav :username="props.profile.username" :items="props.years" :year="props.year" />
    </div>
    <ModeSwitch
      v-if="props.mode"
      :username="props.profile.username"
      :year="props.year"
      :mode="props.mode"
    />
  </div>
</template>
