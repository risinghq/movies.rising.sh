<script setup lang="ts">
import { useResultAction } from "@/composables/useResultAction";
import { trackedText, type LibraryStatus } from "@/shared/library-status";

const props = defineProps<{
  media: string;
  mediaType: "movie" | "show";
  status: LibraryStatus | null;
}>();

const { state, doneLabel, action, act } = useResultAction({
  media: props.media,
  mediaType: props.mediaType,
  tracked: props.status !== null,
  trackedLabel: trackedText(props.status),
});
</script>

<template>
  <p v-if="state === 'done'" class="inline-flex min-h-9 items-center gap-1.5 text-xs text-fg-muted">
    <span class="i-lucide:check size-3.5 text-green-500" aria-hidden="true" />
    {{ doneLabel }}
  </p>
  <button v-else type="button" class="title-button" :disabled="state === 'saving'" @click="act">
    <span
      :class="state === 'saving' ? 'i-lucide:loader-circle animate-spin' : action.icon"
      class="size-3.5"
      aria-hidden="true"
    />
    {{ action.label }}
  </button>
</template>
