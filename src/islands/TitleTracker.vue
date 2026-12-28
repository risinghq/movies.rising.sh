<script setup lang="ts">
import type { Props as TitlePage } from "../../pages/media/[slug]/index.server";
import TrackerPanel from "@/components/media/TrackerPanel.vue";
import { useTitleTracker } from "@/composables/useTitleTracker";

/** Where the viewer is with a title, on a page that shows nothing else of it. */
const props = defineProps<{
  media: TitlePage["media"];
  tracking: TitlePage["tracking"];
  /** Where a guest comes back to after signing in. */
  pagePath: string;
}>();

const tracker = useTitleTracker({ media: props.media, tracking: props.tracking });
</script>

<template>
  <TrackerPanel :tracker="tracker" :media-id="media.id" :page-path="pagePath" />
</template>
