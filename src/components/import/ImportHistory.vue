<script setup lang="ts">
import { Link } from "@void/vue";
import PanelSection from "@/components/ui/PanelSection.vue";
import { dayText } from "@/shared/dates";
import type { ImportState } from "@/shared/import";
import { sourceName } from "./format";

type Row = { id: string; source: string; state: ImportState; createdOn: string };
defineProps<{ imports: Row[] }>();

const STATE_LABEL: Record<ImportState, string> = {
  scanned: "waiting for review",
  importing: "importing",
  done: "imported",
  failed: "failed",
  undone: "undone",
};
</script>

<template>
  <PanelSection title="past imports">
    <Link
      v-for="row in imports"
      :key="row.id"
      :href="`/import?id=${row.id}`"
      class="flex min-h-11 items-center gap-3 px-4 py-2.5 font-mono text-xs transition-colors duration-150 hover:bg-bg-muted focus-ring"
    >
      <span class="text-sm text-fg">{{ sourceName(row.source) }}</span>
      <span class="text-fg-subtle">{{ dayText(row.createdOn) }}</span>
      <span class="ms-auto text-fg-muted">{{ STATE_LABEL[row.state] }}</span>
    </Link>
  </PanelSection>
</template>
