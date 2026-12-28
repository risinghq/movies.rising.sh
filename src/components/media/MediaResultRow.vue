<script setup lang="ts">
import { computed } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import { useResultAction } from "@/composables/useResultAction";
import MediaRowLink from "./MediaRowLink.vue";
import { yearOf } from "@/shared/format-media";
import type { MediaRef } from "@/shared/tracking";

const props = defineProps<{
  title: string;
  mediaType: "movie" | "show";
  posterPath?: string | null;
  releaseDate?: string | null;
  slug?: string | null;
  media: MediaRef;
  tracked?: boolean;
  active?: boolean;
}>();

const year = computed(() => yearOf(props.releaseDate));

const { state, doneLabel, action, act } = useResultAction({
  media: props.media,
  mediaType: props.mediaType,
  tracked: props.tracked,
});
</script>

<template>
  <div
    class="flex items-center gap-2 rounded-lg pr-1.5 transition-colors"
    :class="active ? 'bg-bg-elevated' : 'hover:bg-bg-elevated'"
    :data-active="active ? 'true' : undefined"
  >
    <MediaRowLink
      :title="title"
      :media-type="mediaType"
      :poster-path="posterPath"
      :year="year"
      :slug="slug"
    />

    <span
      v-if="state === 'done'"
      class="shrink-0 inline-flex items-center gap-1 px-2 py-1 font-mono text-xs text-fg-subtle"
    >
      <span class="i-lucide:check size-3.5 text-status-completed" aria-hidden="true" />
      {{ doneLabel }}
    </span>
    <Button v-else focusable-when-disabled :disabled="state === 'saving'" @click="act">
      <span :class="action.icon" class="w-3.5 h-3.5" aria-hidden="true" />
      {{ state === "saving" ? "..." : action.label }}
    </Button>
  </div>
</template>
