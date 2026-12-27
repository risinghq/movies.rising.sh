<script setup lang="ts">
import { computed, ref } from "vue";
import type { ListedPost } from "@/read-models/voice-page";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import EpisodeRow from "@/components/voices/EpisodeRow.vue";

/** The episodes of a show that someone came to as a guest. */
const props = defineProps<{
  voice: { slug: string; name: string };
  episodes: ListedPost[];
}>();

// The filmography is what the page is about, so it stays near the top.
const PREVIEW = 2;

const isExpanded = ref(false);
const visible = computed(() =>
  isExpanded.value ? props.episodes : props.episodes.slice(0, PREVIEW),
);
</script>

<template>
  <section class="flex flex-col gap-4 font-mono">
    <SectionTitle>on {{ voice.name }} · {{ episodes.length }}</SectionTitle>

    <ul class="flex flex-col divide-y divide-border border-y border-border">
      <li v-for="episode in visible" :key="episode.id">
        <EpisodeRow :voice-slug="voice.slug" :post="episode" />
      </li>
    </ul>

    <button
      v-if="visible.length < episodes.length"
      type="button"
      class="min-h-11 self-start text-xs text-fg-muted transition-colors hover:text-accent sm:min-h-6"
      @click="isExpanded = true"
    >
      show all {{ episodes.length }}
    </button>
  </section>
</template>
