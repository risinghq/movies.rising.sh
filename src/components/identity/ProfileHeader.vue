<script setup lang="ts">
import { computed } from "vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import Avatar from "./Avatar.vue";
import type { AvatarColor } from "@/shared/types/identity";

const props = defineProps<{
  identity: {
    displayName: string;
    username: string | null;
    avatarEmoji: string | null;
    avatarColor: AvatarColor | null;
    joinedAt: number;
  };
}>();

// UTC, so the server and every visitor's browser render the same month.
const joinedFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const joined = computed(() => joinedFormat.format(props.identity.joinedAt));
</script>

<template>
  <!-- The avatar spans the rows beside it: name and handle on a phone, the stats too from sm.
       The aside joins the first row only from lg; narrower, it would squeeze the name column. -->
  <header
    class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1 sm:gap-x-6 lg:grid-cols-[auto_minmax(0,1fr)_auto]"
  >
    <Avatar
      :emoji="props.identity.avatarEmoji"
      :color="props.identity.avatarColor"
      :name="props.identity.displayName"
      class="row-span-2 [--avatar-size:56px] sm:(row-span-3 [--avatar-size:112px])"
    />
    <PageTitle class="truncate">{{ props.identity.displayName }}</PageTitle>
    <div class="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-fg-muted sm:text-[0.8125rem]">
      <span v-if="props.identity.username">@{{ props.identity.username }}</span>
      <span>joined {{ joined }}</span>
    </div>
    <div v-if="$slots.meta" class="col-span-2 mt-3 sm:(col-span-1 col-start-2 mt-1)">
      <slot name="meta" />
    </div>
    <div
      v-if="$slots.aside"
      class="col-span-2 mt-4 flex flex-col items-start gap-3 lg:(col-span-1 col-start-3 row-start-1 row-span-3 mt-0 items-end self-start)"
    >
      <slot name="aside" />
    </div>
  </header>
</template>
