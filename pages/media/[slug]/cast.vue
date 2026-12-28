<script setup lang="ts">
import type { Props } from "./cast.server";
import MediaHeader from "@/components/media/MediaHeader.vue";
import PersonChip from "@/components/PersonChip.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import TitleTracker from "@/islands/TitleTracker.vue";
import { Island } from "@/pages-runtime/Island";
import { mediaPagePath } from "@/shared/media-page";

const props = defineProps<Props>();

function caption(episodeCount: number | null): string | null {
  if (props.media.mediaType !== "show" || !episodeCount) return null;
  return `${episodeCount} episode${episodeCount > 1 ? "s" : ""}`;
}
</script>

<template>
  <main class="flex-1">
    <MediaHeader :media="media" page="cast">
      <Island
        :of="TitleTracker"
        :media="media"
        :tracking="tracking"
        :page-path="mediaPagePath(media.slug, 'cast')"
      />
    </MediaHeader>

    <section v-if="cast.length" class="container flex flex-col gap-4 pt-6 pb-10 sm:(pt-8 pb-16)">
      <SectionTitle>cast · {{ cast.length }}</SectionTitle>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        <PersonChip
          v-for="member in cast"
          :key="member.id"
          :name="member.name"
          :slug="member.slug"
          :profile-path="member.profilePath"
          :subtitle="member.character"
          :caption="caption(member.episodeCount)"
        />
      </div>
    </section>

    <EmptyState v-else icon="i-lucide:users" title="no cast recorded for this title" />
  </main>
</template>
