<script setup lang="ts">
import type { Props as TitlePage } from "../../../pages/media/[slug]/index.server";
import TitleTracker from "@/islands/TitleTracker.vue";
import { Island } from "@/pages-runtime/Island";
import { trackedMedia, type MediaPage } from "@/shared/media-page";
import MediaHeader from "./MediaHeader.vue";

/**
 * One tab of a title. Everything outside the panel must be the same on each tab:
 * the browser keeps it and changes the panel only. See `src/pages-runtime/tabs.ts`.
 */
defineProps<{
  media: TitlePage["media"];
  tracking: TitlePage["tracking"];
  page: MediaPage;
}>();
</script>

<template>
  <main class="flex-1 pb-10 sm:pb-16">
    <MediaHeader :media="media" :page="page">
      <Island
        :of="TitleTracker"
        group="title"
        :media="trackedMedia(media)"
        :slug="media.slug"
        :tracking="tracking"
      />
    </MediaHeader>

    <div data-tab-panel>
      <slot />
    </div>
  </main>
</template>
