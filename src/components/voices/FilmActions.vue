<script setup lang="ts">
import { Button } from "@risinghq/ui/vapor/button";
import { useResultAction } from "@/composables/useResultAction";
import { trackedText, type LibraryStatus } from "@/shared/library-status";

const props = defineProps<{
  media: string;
  mediaType: "movie" | "show";
  status: LibraryStatus | null;
}>();

const { state, doneLabel, add, log } = useResultAction({
  media: props.media,
  mediaType: props.mediaType,
  tracked: props.status !== null,
  trackedLabel: trackedText(props.status),
});
</script>

<template>
  <p v-if="state === 'done'" class="inline-flex min-h-9 items-center gap-1.5 text-xs text-fg-muted">
    <span class="i-lucide:check size-3.5 text-status-completed" aria-hidden="true" />
    {{ doneLabel }}
  </p>
  <div v-else class="flex flex-wrap gap-2">
    <Button focusable-when-disabled :disabled="state === 'saving'" @click="add">
      want to watch
    </Button>
    <Button
      v-if="mediaType === 'movie'"
      focusable-when-disabled
      :disabled="state === 'saving'"
      @click="log"
    >
      watched
    </Button>
  </div>
</template>
