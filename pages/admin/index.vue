<script setup lang="ts">
import { ref } from "vue";
import type { Props } from "./index.server";

const props = defineProps<Props>();

const slug = ref("");
const message = ref("");
const busy = ref(false);

async function post(path: string, body?: unknown) {
  busy.value = true;
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    const data = (await res.json()) as { error?: string; enqueued?: number };
    message.value = res.ok
      ? `done${data.enqueued === undefined ? "" : `: ${data.enqueued} queued`}`
      : (data.error ?? "failed");
  } finally {
    busy.value = false;
  }
}

const when = (ms: number) => new Date(ms).toISOString().slice(0, 16).replace("T", " ");
</script>

<template>
  <main class="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-10">
    <h1 class="text-lg font-semibold">catalog</h1>

    <dl class="grid grid-cols-2 gap-3 font-mono text-sm sm:grid-cols-4">
      <div>
        <dt class="text-fg-subtle">indexed</dt>
        <dd>{{ props.overview.indexed }}</dd>
      </div>
      <div>
        <dt class="text-fg-subtle">known</dt>
        <dd>{{ props.overview.known }}</dd>
      </div>
      <div>
        <dt class="text-fg-subtle">due</dt>
        <dd>{{ props.overview.due }}</dd>
      </div>
      <div>
        <dt class="text-fg-subtle">failed</dt>
        <dd>{{ props.overview.failed }}</dd>
      </div>
      <div>
        <dt class="text-fg-subtle">queued, 24h</dt>
        <dd>{{ props.overview.queuedLastDay }} / {{ props.queueBudget }}</dd>
      </div>
      <div>
        <dt class="text-fg-subtle">oldest due</dt>
        <dd>{{ props.overview.oldestDueAt ? when(props.overview.oldestDueAt) : "none" }}</dd>
      </div>
    </dl>

    <form class="flex gap-2" @submit.prevent="post('/api/admin/index-title', { slug })">
      <input
        v-model="slug"
        placeholder="title slug"
        class="flex-1 rounded-lg border border-border bg-bg-subtle px-3 py-2 text-sm"
      />
      <button :disabled="busy || !slug" class="rounded-lg border border-border px-3 py-2 text-sm">
        index title
      </button>
    </form>

    <div class="flex items-center gap-3">
      <button
        :disabled="busy"
        class="rounded-lg border border-border px-3 py-2 text-sm"
        @click="post('/api/admin/reconcile')"
      >
        run refresh now
      </button>
      <span class="text-xs font-mono text-fg-subtle">{{ message }}</span>
    </div>

    <section class="flex flex-col gap-2">
      <h2 class="text-xs font-mono uppercase tracking-wider text-fg-subtle">recent runs</h2>
      <p v-if="props.runs.length === 0" class="text-sm text-fg-subtle">no runs yet</p>
      <ul class="divide-y divide-border font-mono text-xs">
        <li v-for="run in props.runs" :key="run.id" class="flex justify-between gap-3 py-1.5">
          <span>{{ when(run.createdAt) }}</span>
          <span>{{ run.kind }}</span>
          <span class="truncate">{{ run.detail ?? "" }}</span>
          <span>{{ run.count }}</span>
        </li>
      </ul>
    </section>
  </main>
</template>
