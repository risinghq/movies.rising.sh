<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./talk.server";
import CommunityStats from "@/components/community/CommunityStats.vue";
import RecentDays from "@/components/community/RecentDays.vue";
import StatusBreakdown from "@/components/community/StatusBreakdown.vue";
import WatchChart from "@/components/community/WatchChart.vue";
import MediaHeader from "@/components/media/MediaHeader.vue";
import VoiceTalk from "@/components/voices/VoiceTalk.vue";
import { useTitleTracker } from "@/composables/useTitleTracker";
import { STATS_MIN_TRACKED } from "@/shared/community";

const props = defineProps<Props>();
const tracker = useTitleTracker({ media: props.media, tracking: props.tracking });

const hasActivity = computed(() => props.timeline.viewers > 0 || props.stats.trackedCount > 0);
</script>

<template>
  <main class="flex-1">
    <MediaHeader :media="media" page="talk" :tracker="tracker" />

    <div class="container w-full flex flex-col gap-10 pt-4 pb-10 font-mono sm:(pt-6 pb-16)">
      <VoiceTalk v-for="voice in talk" :key="voice.slug" :voice="voice" :film="media" />

      <section class="flex flex-col gap-6 sm:gap-7">
        <h2 class="text-[0.9375rem] font-medium text-fg">watched on track</h2>

        <div
          v-if="!hasActivity"
          class="rounded-lg border border-dashed border-border px-4 py-6 text-[0.8125rem]"
        >
          <p class="text-fg-muted">nobody has watched this here yet</p>
          <p class="mt-1 text-fg-subtle">
            stats show once {{ STATS_MIN_TRACKED }} people track this title
          </p>
        </div>

        <template v-else>
          <CommunityStats :timeline="timeline" :stats="stats" />
          <StatusBreakdown :stats="stats" />
          <div class="grid gap-6 lg:(grid-cols-[minmax(0,1fr)_340px] gap-x-14)">
            <WatchChart :timeline="timeline" />
            <RecentDays :days="timeline.days" />
          </div>
        </template>
      </section>
    </div>
  </main>
</template>
