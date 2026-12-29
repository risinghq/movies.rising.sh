<script setup lang="ts">
import TrackerPanel from "@/components/media/TrackerPanel.vue";
import { useTitleTracker } from "@/composables/useTitleTracker";
import type { TitleTracking } from "@/domain/tracking/title-view";
import { mediaPagePath, type TrackedMedia } from "@/shared/media-page";

/** Where the viewer is with a title. It stays while the tabs below it change. */
const props = defineProps<{
  media: TrackedMedia;
  slug: string;
  tracking: TitleTracking;
}>();

const tracker = useTitleTracker({ media: props.media, tracking: props.tracking });
</script>

<template>
  <TrackerPanel
    :tracker="tracker"
    :media-id="media.id"
    :page-path="mediaPagePath(slug, 'overview')"
  />
</template>
