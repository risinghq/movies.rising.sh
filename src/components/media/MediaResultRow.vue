<script setup lang="ts">
import { computed } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import { useResultAction } from "@/composables/useResultAction";
import MediaRowLink from "./MediaRowLink.vue";
import StatusWord from "./StatusWord.vue";
import { yearOf } from "@/shared/format-media";
import type { LibraryStatus } from "@/shared/library-status";
import type { MediaRef } from "@/shared/tracking";

const props = defineProps<{
  title: string;
  mediaType: "movie" | "show";
  posterPath?: string | null;
  releaseDate?: string | null;
  slug?: string | null;
  media: MediaRef;
  status?: LibraryStatus | null;
  active?: boolean;
}>();

const year = computed(() => yearOf(props.releaseDate));

const { saving, current, action, act } = useResultAction({
  media: props.media,
  mediaType: props.mediaType,
  status: props.status ?? null,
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

    <StatusWord v-if="current" :status="current" class="shrink-0 px-2 py-1 font-mono" />
    <Button v-else focusable-when-disabled :disabled="saving" @click="act">
      <span :class="action.icon" class="w-3.5 h-3.5" aria-hidden="true" />
      {{ saving ? "..." : action.label }}
    </Button>
  </div>
</template>
