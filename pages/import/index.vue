<script setup lang="ts">
import { Link } from "@void/vue";
import type { Props } from "./index.server";
import ImportDone from "@/components/import/ImportDone.vue";
import ImportHistory from "@/components/import/ImportHistory.vue";
import ImportProgress from "@/components/import/ImportProgress.vue";
import ImportReview from "@/components/import/ImportReview.vue";
import ImportUndo from "@/components/import/ImportUndo.vue";
import ImportSources from "@/components/import/ImportSources.vue";
import { sourceName } from "@/components/import/format";
import PageHeader from "@/components/ui/PageHeader.vue";

const props = defineProps<Props>();
</script>

<template>
  <main class="page-shell">
    <PageHeader title="import">bring your history from another tracker.</PageHeader>

    <div v-if="props.selected" class="flex max-w-2xl flex-col gap-8">
      <ImportReview
        v-if="props.selected.state === 'scanned' && props.selected.summary"
        :id="props.selected.id"
        :source-name="sourceName(props.selected.source)"
        :summary="props.selected.summary"
      />
      <ImportProgress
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
        <ImportUndo :id="props.selected.id" />
      </section>
      <Link href="/import" class="accent-link self-start">all imports</Link>
    </div>

    <div v-else class="flex max-w-4xl flex-col gap-10">
      <ImportSources />
      <ImportHistory v-if="props.imports.length" :imports="props.imports" />
    </div>
  </main>
</template>
