<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { Ledger } from "@/domain/insights/mirror";
import PageSection from "@/components/ui/PageSection.vue";
import { dayText } from "@/shared/dates";
import { countText } from "@/shared/voices";

const props = defineProps<{
  ledger: Ledger;
}>();

const hasLedger = computed(() => props.ledger.droppedCount > 0 || props.ledger.ghosted.length > 0);
</script>

<template>
  <PageSection
    v-if="hasLedger"
    title="the honest ledger"
    hint="the shows you drifted away from, no judgement."
  >
    <ul v-if="ledger.ghosted.length > 0" class="panel font-mono">
      <li v-for="show in ledger.ghosted" :key="show.mediaId">
        <Link
          :href="`/media/${show.slug}`"
          class="group flex items-center justify-between gap-4 px-4 py-3 focus-ring focus-visible:ring-inset"
        >
          <span class="flex min-w-0 flex-col gap-0.5">
            <span class="truncate text-sm text-fg transition-colors group-hover:text-accent">
              {{ show.title }}
            </span>
            <span class="text-xs text-fg-subtle">
              {{ show.watchedEpisodeCount }} of {{ show.airedEpisodeCount }} episodes, last on
              {{ dayText(show.lastWatchedAt) }}
            </span>
          </span>
          <span
            class="i-lucide:chevron-right size-4 shrink-0 text-fg-subtle transition-colors group-hover:text-accent"
            aria-hidden="true"
          />
        </Link>
      </li>
    </ul>

    <p v-if="ledger.droppedCount > 0" class="font-mono text-xs text-fg-subtle">
      {{ countText(ledger.droppedCount, "title") }} dropped.
    </p>
  </PageSection>
</template>
