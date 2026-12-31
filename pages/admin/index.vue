<script setup lang="ts">
import { computed } from "vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import PageSection from "@/components/ui/PageSection.vue";
import CatalogRefresh from "@/islands/CatalogRefresh.vue";
import { Island } from "@/pages-runtime/Island";
import type { Props } from "./index.server";

const props = defineProps<Props>();

const facts = computed(() => {
  const { indexed, known, due, failed, queuedLastDay, oldestDueAt } = props.overview;
  return [
    { label: "indexed", value: indexed },
    { label: "known", value: known },
    { label: "due", value: due },
    { label: "failed", value: failed },
    { label: "queued, 24h", value: `${queuedLastDay} / ${props.queueBudget}` },
    { label: "oldest due", value: oldestDueAt ? timeText(oldestDueAt) : "none" },
  ];
});

function timeText(ms: number) {
  return new Date(ms).toISOString().slice(0, 16).replace("T", " ");
}
</script>

<template>
  <main class="page-shell">
    <PageHeader title="catalog" />

    <div class="flex max-w-3xl flex-col gap-10">
      <dl class="grid grid-cols-2 gap-4 font-mono text-sm tabular-nums sm:grid-cols-3">
        <div v-for="fact in facts" :key="fact.label" class="flex flex-col gap-1">
          <dt class="text-xs text-fg-subtle">{{ fact.label }}</dt>
          <dd>{{ fact.value }}</dd>
        </div>
      </dl>

      <PageSection title="refresh">
        <Island :of="CatalogRefresh" />
      </PageSection>

      <PageSection title="who is talking" hint="Listen to a show and name the voices in it.">
        <a href="/admin/talk" class="accent-link self-start">lines without a name</a>
      </PageSection>

      <PageSection title="recent runs">
        <p v-if="runs.length === 0" class="font-mono text-sm text-fg-subtle">no runs yet</p>
        <ul v-else class="divide-y divide-border font-mono text-xs">
          <li v-for="run in runs" :key="run.id" class="flex justify-between gap-3 py-2">
            <span>{{ timeText(run.createdAt) }}</span>
            <span>{{ run.kind }}</span>
            <span class="truncate">{{ run.detail ?? "" }}</span>
            <span>{{ run.count }}</span>
          </li>
        </ul>
      </PageSection>

      <PageSection :title="`quotes, last ${usageDays} days`">
        <table class="w-full font-mono text-xs">
          <thead class="text-fg-subtle">
            <tr>
              <th scope="col" class="py-2 text-left font-normal">page</th>
              <th scope="col" class="py-2 text-right font-normal">played</th>
              <th scope="col" class="py-2 text-right font-normal">finished</th>
              <th scope="col" class="py-2 text-right font-normal">film added after</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border tabular-nums">
            <tr v-for="row in usage" :key="row.place">
              <th scope="row" class="py-2 text-left font-normal">{{ row.place }}</th>
              <td class="py-2 text-right">{{ row.quote_played }}</td>
              <td class="py-2 text-right">{{ row.quote_finished }}</td>
              <td class="py-2 text-right">{{ row.film_added }}</td>
            </tr>
          </tbody>
        </table>
      </PageSection>
    </div>
  </main>
</template>
