<script setup lang="ts">
import type { Props } from "./crew.server";
import TitlePage from "@/components/media/TitlePage.vue";
import PersonChip from "@/components/PersonChip.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import { craftPath } from "@/shared/crafts";
import { mediaPagePath } from "@/shared/media-page";

const props = defineProps<Props>();

const crewPath = mediaPagePath(props.media.slug, "crew");

function departmentHref(department: string) {
  return `${crewPath}?department=${encodeURIComponent(department)}`;
}
</script>

<template>
  <TitlePage :media="media" :tracking="tracking" page="crew">
    <EmptyState
      v-if="crewGroups.length === 0"
      icon="i-lucide:users"
      title="no crew recorded for this title"
    />

    <div v-else class="container flex flex-col gap-10 pt-6 sm:pt-8">
      <section v-for="group in crewGroups" :key="group.department" class="flex flex-col gap-4">
        <div class="flex flex-wrap items-baseline justify-between gap-x-6">
          <SectionTitle>{{ group.department.toLowerCase() }} · {{ group.total }}</SectionTitle>
          <div v-if="group.crafts.length" class="flex flex-wrap gap-x-4 font-mono text-xs">
            <span class="py-2 text-fg-subtle">names to know:</span>
            <a
              v-for="craft in group.crafts"
              :key="craft.slug"
              :href="craftPath(craft.slug)"
              class="quiet-link py-2"
            >
              {{ craft.name }}
            </a>
          </div>
        </div>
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
          data-tab
        >
          all {{ group.total }} in {{ group.department.toLowerCase() }}
        </a>
        <a
          v-else-if="group.department === expanded"
          :href="crewPath"
          class="accent-link self-start"
          data-tab
        >
          show fewer
        </a>
      </section>
    </div>
  </TitlePage>
</template>
