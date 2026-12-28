<script setup lang="ts">
import type { Props } from "./crew.server";
import MediaHeader from "@/components/media/MediaHeader.vue";
import PersonChip from "@/components/PersonChip.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import TitleTracker from "@/islands/TitleTracker.vue";
import { Island } from "@/pages-runtime/Island";
import { mediaPagePath } from "@/shared/media-page";

const props = defineProps<Props>();

const crewPath = mediaPagePath(props.media.slug, "crew");

function departmentHref(department: string) {
  return `${crewPath}?department=${encodeURIComponent(department)}`;
}
</script>

<template>
  <main class="flex-1">
    <MediaHeader :media="media" page="crew">
      <Island
        :of="TitleTracker"
        :media="media"
        :tracking="tracking"
        :page-path="mediaPagePath(media.slug, 'crew')"
      />
    </MediaHeader>

    <EmptyState
      v-if="crewGroups.length === 0"
      icon="i-lucide:users"
      title="no crew recorded for this title"
    />

    <div v-else class="container flex flex-col gap-10 pt-6 pb-10 sm:(pt-8 pb-16)">
      <section v-for="group in crewGroups" :key="group.department" class="flex flex-col gap-4">
        <SectionTitle>{{ group.department.toLowerCase() }} · {{ group.total }}</SectionTitle>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          <PersonChip
            v-for="member in group.members"
            :key="member.id"
            :name="member.name"
            :slug="member.slug"
            :profile-path="member.profilePath"
            :subtitle="member.job"
          />
        </div>
        <a
          v-if="group.members.length < group.total"
          :href="departmentHref(group.department)"
          class="accent-link self-start"
        >
          all {{ group.total }} in {{ group.department.toLowerCase() }}
        </a>
        <a
          v-else-if="group.department === expanded"
          :href="crewPath"
          class="accent-link self-start"
        >
          show fewer
        </a>
      </section>
    </div>
  </main>
</template>
