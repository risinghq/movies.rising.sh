<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./talk.server";
import CommunityStats from "@/components/community/CommunityStats.vue";
import RecentDays from "@/components/community/RecentDays.vue";
import StatusBreakdown from "@/components/community/StatusBreakdown.vue";
import WatchChart from "@/components/community/WatchChart.vue";
import MediaHeader from "@/components/media/MediaHeader.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import VoiceTalk from "@/components/voices/VoiceTalk.vue";
import TitleTracker from "@/islands/TitleTracker.vue";
import { Island } from "@/pages-runtime/Island";
import { mediaPagePath } from "@/shared/media-page";

const props = defineProps<Props>();

const hasActivity = computed(() => props.timeline.viewers > 0 || props.stats.trackedCount > 0);
</script>

<template>
  <main class="flex-1">
    <MediaHeader :media="media" page="talk">
      <Island
        :of="TitleTracker"
        :media="media"
        :tracking="tracking"
        :page-path="mediaPagePath(media.slug, 'talk')"
      />
    </MediaHeader>

    <div class="container flex flex-col gap-10 pt-6 pb-10 font-mono sm:(pt-8 pb-16)">
      <VoiceTalk v-for="voice in talk" :key="voice.slug" :voice="voice" :film="media" />

      <section class="flex flex-col gap-4">
        <SectionTitle>watched on track</SectionTitle>

        <p v-if="!hasActivity" class="text-sm text-fg-subtle">nobody has watched this here yet.</p>

        <div v-else class="flex flex-col gap-8">
          <CommunityStats :timeline="timeline" :stats="stats" />
          <StatusBreakdown :stats="stats" />
          <div class="grid gap-8 lg:(grid-cols-[minmax(0,1fr)_340px] gap-x-14)">
            <WatchChart :timeline="timeline" />
            <RecentDays :days="timeline.days" />
          </div>
        </div>
      </section>
    </div>
  </main>
</template>
