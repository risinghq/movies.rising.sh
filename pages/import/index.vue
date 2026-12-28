<script setup lang="ts">
import type { Props } from "./index.server";
import ImportDone from "@/components/import/ImportDone.vue";
import ImportHistory from "@/components/import/ImportHistory.vue";
import ImportProgress from "@/islands/ImportProgress.vue";
import ImportReview from "@/islands/ImportReview.vue";
import ImportUndo from "@/islands/ImportUndo.vue";
import ImportSources from "@/islands/ImportSources.vue";
import { sourceName } from "@/components/import/format";
import { Island } from "@/pages-runtime/Island";
import PageHeader from "@/components/ui/PageHeader.vue";

const props = defineProps<Props>();
</script>

<template>
  <main class="page-shell">
    <PageHeader title="import">bring your history from another tracker.</PageHeader>

    <div v-if="props.selected" class="flex max-w-2xl flex-col gap-8">
      <Island
        :of="ImportReview"
        wake="load"
        v-if="props.selected.state === 'scanned' && props.selected.summary"
        :id="props.selected.id"
        :source-name="sourceName(props.selected.source)"
        :summary="props.selected.summary"
      />
      <Island
        :of="ImportProgress"
        wake="load"
        v-else-if="props.selected.state === 'importing'"
        :id="props.selected.id"
        :source-name="sourceName(props.selected.source)"
      />
      <ImportDone
        v-else-if="props.selected.state === 'done' && props.selected.report"
        :id="props.selected.id"
        :source-name="sourceName(props.selected.source)"
        :report="props.selected.report"
      />
      <section v-else-if="props.selected.state === 'undone'" class="flex flex-col gap-1">
        <p class="font-mono text-fg">import undone</p>
        <p class="text-sm text-fg-muted">
          what this import from {{ sourceName(props.selected.source) }} added is gone.
        </p>
      </section>
      <section v-else class="flex flex-col gap-4">
        <div class="flex flex-col gap-1">
          <p class="font-mono text-fg">import failed</p>
          <p class="text-sm text-fg-muted">
            it stopped partway, after three tries. undo it, then import again from the start.
          </p>
        </div>
        <Island :of="ImportUndo" :id="props.selected.id" />
      </section>
      <a href="/import" class="accent-link self-start">all imports</a>
    </div>

    <div v-else class="flex max-w-4xl flex-col gap-10">
      <Island :of="ImportSources" wake="load" />
      <ImportHistory v-if="props.imports.length" :imports="props.imports" />
    </div>
  </main>
</template>
