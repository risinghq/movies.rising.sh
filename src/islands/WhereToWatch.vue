<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef } from "vue";
import DetailRow from "@/components/media/DetailRow.vue";
import WatchServices from "@/components/media/WatchServices.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import type { MediaType } from "@/domain/catalog/media";
import type { WatchOptionsHere } from "@/shared/watch-options";

/** It asks after the page is up: the answer depends on the country, and the page does not. */
const props = defineProps<{ mediaType: MediaType; tmdbId: number }>();

const here = ref<WatchOptionsHere | null>(null);
const failed = ref(false);
const loading = ref(false);
const section = useTemplateRef<HTMLElement>("section");

const rows = computed(() => {
  const options = here.value?.options;
  if (!options) return [];
  return [
    { label: "stream", services: options.stream },
    { label: "free", services: options.free },
    { label: "rent or buy", services: options.rentOrBuy },
  ].filter((row) => row.services.length > 0);
});

const message = computed(() => {
  if (failed.value) return "could not load the services.";
  if (!here.value) return "looking…";
  if (!here.value.country) return "this depends on the country, and your connection hides it.";
  return rows.value.length > 0 ? "" : `${here.value.country}: no service has it right now.`;
});

async function load() {
  if (loading.value) return;

  loading.value = true;
  try {
    const query = new URLSearchParams({ type: props.mediaType, tmdbId: String(props.tmdbId) });
    const res = await fetch(`/api/media/watch-options?${query}`);
    if (!res.ok) throw new Error(String(res.status));
    here.value = (await res.json()) as WatchOptionsHere;
    failed.value = false;
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

/** The button goes away with the failure, so the focus moves to what replaced it. */
async function retry() {
  await load();
  await nextTick();
  if (!failed.value) section.value?.focus();
}

onMounted(load);
</script>

<template>
  <section ref="section" class="where-to-watch" tabindex="-1">
    <SectionTitle>where to watch</SectionTitle>

    <div class="answer">
      <p class="message" aria-live="polite">
        {{ message }}
        <button v-if="failed" type="button" class="retry focus-ring" @click="retry">
          {{ loading ? "trying…" : "try again" }}
        </button>
      </p>

      <template v-if="here?.options && rows.length > 0">
        <dl class="rows">
          <DetailRow v-for="row in rows" :key="row.label" :label="row.label">
            <WatchServices :services="row.services" />
          </DetailRow>
        </dl>

        <!-- TMDB's terms ask that JustWatch is named beside its data. -->
        <p class="source">
          <span>{{ here.country }} · from JustWatch</span>
          <a :href="here.options.link" class="accent-link">prices and links</a>
        </p>
      </template>
    </div>
  </section>
</template>

<style scoped>
.where-to-watch {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-inline-size: 0;
  outline: none;
  font-family: var(--font-mono, monospace);
  font-size: 0.875rem;
  line-height: 1.5;
}

/* The usual answer is two rows and the source. Its room is kept, so nothing below jumps. */
.answer {
  min-block-size: 8.75rem;
}

.message {
  color: var(--fg-muted);
}

.message:empty {
  display: none;
}

.retry {
  min-block-size: 2.75rem;
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.rows {
  display: grid;
  gap: 0.75rem;
}

.source {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 1rem;
  margin-block-start: 0.25rem;
  color: var(--fg-subtle);
}

.source > a {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
}
</style>
