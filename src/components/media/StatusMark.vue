<script setup lang="ts">
import { computed } from "vue";
import { STATUS_ICONS, statusLabel, type LibraryStatus } from "@/shared/library-status";

/**
 * A state of the library as one mark. Its shape says the same as its colour, for
 * who cannot tell the colours apart. The library's filter shows every mark beside
 * its word, and that is where a member learns them.
 */
const props = defineProps<{
  status: LibraryStatus;
  /** The word is beside it, so the mark has nothing to say. */
  captioned?: boolean;
}>();

const label = computed(() => statusLabel(props.status));
</script>

<template>
  <span
    class="status-mark"
    :class="STATUS_ICONS[status]"
    :data-status="status"
    :role="captioned ? undefined : 'img'"
    :aria-label="captioned ? undefined : label"
    :aria-hidden="captioned ? 'true' : undefined"
    :title="captioned ? undefined : label"
  />
</template>

<style scoped>
.status-mark {
  flex: none;
  inline-size: 0.875rem;
  block-size: 0.875rem;
}

[data-status="planned"] {
  color: var(--status-planned);
}

[data-status="watching"] {
  color: var(--status-watching);
}

[data-status="completed"] {
  color: var(--status-completed);
}

[data-status="paused"] {
  color: var(--status-paused);
}

[data-status="dropped"] {
  color: var(--status-dropped);
}
</style>
