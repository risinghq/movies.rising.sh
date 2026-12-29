<script setup lang="ts">
import { Button } from "@risinghq/ui/vapor/button";
import { useResultAction } from "@/composables/useResultAction";
import StatusWord from "@/components/media/StatusWord.vue";
import type { LibraryStatus } from "@/shared/library-status";

const props = defineProps<{
  media: string;
  mediaType: "movie" | "show";
  status: LibraryStatus | null;
}>();

const { saving, current, add, log } = useResultAction({
  media: props.media,
  mediaType: props.mediaType,
  status: props.status,
});
</script>

<template>
  <StatusWord v-if="current" :status="current" class="min-h-9" />
  <div v-else class="flex flex-wrap gap-2">
    <Button focusable-when-disabled :disabled="saving" @click="add"> want to watch </Button>
    <Button v-if="mediaType === 'movie'" focusable-when-disabled :disabled="saving" @click="log">
      watched
    </Button>
  </div>
</template>
