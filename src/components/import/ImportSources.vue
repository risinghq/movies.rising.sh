<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "@void/vue";
import ErrorText from "@/components/ui/ErrorText.vue";
import Input from "@/components/ui/Input.vue";
import ImportSourceCard from "@/components/import/ImportSourceCard.vue";
import { connectSource, importMessage, scanAnilist, scanExport } from "@/composables/useImportApi";
import type { ConnectedSource, FileSource } from "@/shared/import";

const CONNECTED: { id: ConnectedSource; name: string; brings: string; note?: string }[] = [
  {
    id: "trakt",
    name: "Trakt",
    brings: "watch history, ratings, watchlist, favorites and dropped shows",
  },
  {
    id: "tmdb",
    name: "TMDB",
    brings: "ratings, watchlist and favorites",
    note: "TMDB keeps no watch history, so rated titles arrive without play dates.",
  },
];

const FILES: {
  id: FileSource;
  name: string;
  brings: string;
  exportLink: string;
  thenChoose: string;
  href: string;
  accept: string;
  multiple: boolean;
}[] = [
  {
    id: "letterboxd",
    name: "Letterboxd",
    brings: "diary, ratings, watchlist and favorite films",
    exportLink: "export your data",
    thenChoose: "then choose the ZIP.",
    href: "https://letterboxd.com/settings/data/",
    accept: ".zip,.csv",
    multiple: false,
  },
  {
    id: "imdb",
    name: "IMDb",
    brings: "ratings and watchlist",
    exportLink: "export your ratings and watchlist",
    thenChoose: "then choose both CSVs.",
    href: "https://www.imdb.com/exports/",
    accept: ".csv,.zip",
    multiple: true,
  },
];

const router = useRouter();
const busy = ref<ConnectedSource | FileSource | "anilist" | null>(null);
const error = ref("");
const anilistName = ref("");

async function readAnilist() {
  busy.value = "anilist";
  error.value = "";
  const result = await scanAnilist(anilistName.value);
  if (!result.ok) {
    busy.value = null;
    error.value = importMessage(result.error);
    return;
  }
  void router.visit(`/import?id=${result.value.id}`);
}

async function connect(source: ConnectedSource) {
  busy.value = source;
  error.value = "";
  const result = await connectSource(source);
  if (!result.ok) {
    busy.value = null;
    error.value = importMessage(result.error);
    return;
  }
  window.location.assign(result.value);
}

async function upload(source: FileSource, event: Event) {
  const input = event.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = "";
  if (files.length === 0) return;
  busy.value = source;
  error.value = "";
  const result = await scanExport(source, files);
  if (!result.ok) {
    busy.value = null;
    error.value = importMessage(result.error);
    return;
  }
  void router.visit(`/import?id=${result.value.id}`);
}
</script>

<template>
  <section class="flex flex-col gap-3">
    <h2 class="text-xs font-mono text-fg-subtle uppercase tracking-wider">bring your history</h2>
    <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <ImportSourceCard
        v-for="source in CONNECTED"
        :key="source.id"
        :name="source.name"
        :brings="source.brings"
      >
        <template v-if="source.note" #note>{{ source.note }}</template>
        <button type="button" class="btn" :disabled="busy !== null" @click="connect(source.id)">
          <span class="i-lucide:plug size-4" aria-hidden="true" />
          {{ busy === source.id ? "opening..." : `connect ${source.name}` }}
        </button>
      </ImportSourceCard>
      <ImportSourceCard
        name="AniList"
        brings="anime you watched, are watching, plan to watch or dropped, scores and favorites"
      >
        <template #note>
          the list must be public. AniList keeps no episode dates, so episodes arrive undated.
        </template>
        <form class="flex items-center gap-2" @submit.prevent="readAnilist">
          <Input
            v-model="anilistName"
            class="h-11 min-w-0 flex-1 sm:h-9"
            placeholder="username"
            aria-label="AniList username"
            autocomplete="off"
            spellcheck="false"
            required
            :disabled="busy !== null"
          />
          <button type="submit" class="btn" :disabled="busy !== null">
            <span class="i-lucide:list-video size-4" aria-hidden="true" />
            {{ busy === "anilist" ? "reading list..." : "read list" }}
          </button>
        </form>
      </ImportSourceCard>
      <ImportSourceCard
        v-for="source in FILES"
        :key="source.id"
        :name="source.name"
        :brings="source.brings"
      >
        <template #note>
          <a
            :href="source.href"
            target="_blank"
            rel="noopener"
            class="text-accent hover:underline"
            >{{ source.exportLink }}</a
          >, {{ source.thenChoose }}
        </template>
        <label
          class="btn cursor-pointer focus-within:(ring-2 ring-fg/50 ring-offset-2)"
          :class="{ 'pointer-events-none opacity-60': busy !== null }"
        >
          <span
            :class="
              busy === source.id
                ? 'i-lucide:loader-circle motion-safe:animate-spin'
                : 'i-lucide:file-up'
            "
            class="w-4 h-4"
            aria-hidden="true"
          />
          {{ busy === source.id ? "matching titles..." : `choose ${source.name} export` }}
          <input
            type="file"
            class="sr-only"
            :accept="source.accept"
            :multiple="source.multiple"
            :disabled="busy !== null"
            @change="upload(source.id, $event)"
          />
        </label>
      </ImportSourceCard>
    </ul>
    <p v-if="busy === 'letterboxd' || busy === 'imdb'" role="status" class="text-xs text-fg-subtle">
      matching each title to TMDB. a few thousand titles take under a minute.
    </p>
    <ErrorText :message="error" />
    <p class="text-xs text-fg-subtle">nothing is written to your library until you review it.</p>
  </section>
</template>
