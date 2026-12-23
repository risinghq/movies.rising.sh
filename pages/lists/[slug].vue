<script setup lang="ts">
import { computed, ref } from "vue";
import { Link } from "@void/vue";
import type { Props } from "./[slug].server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import SearchResultCard from "@/components/media/SearchResultCard.vue";
import { LIBRARY_STATUS_LABELS, type LibraryStatus } from "@/shared/library-status";

const props = defineProps<Props>();

const seen = ref(
  new Set(props.titles.filter((t) => t.status === "completed").map((t) => t.tmdbId)),
);
const progressText = computed(() =>
  props.signedIn
    ? `${seen.value.size} of ${props.titles.length} seen`
    : `${props.titles.length} films`,
);

function statusLabel(status: LibraryStatus | null) {
  if (!status) return undefined;
  return status === "completed" ? "watched" : LIBRARY_STATUS_LABELS[status];
}

function setSeen(tmdbId: number, watched: boolean) {
  if (watched) seen.value.add(tmdbId);
  else seen.value.delete(tmdbId);
}
</script>

<template>
  <main class="container w-full flex-1 flex flex-col gap-6 py-8 font-mono sm:py-12">
    <header class="flex flex-col gap-2">
      <Link href="/lists" class="self-start text-xs quiet-link rounded">lists</Link>
      <h1 class="text-xl font-semibold leading-tight text-fg sm:text-[1.75rem]">{{ list.name }}</h1>
      <p class="max-w-prose text-sm text-fg-muted">{{ list.description }}</p>
      <p class="flex flex-wrap gap-x-2 text-xs text-fg-subtle">
        <a :href="list.source.url" class="quiet-link rounded underline underline-offset-2">
          from {{ list.source.name }} on Instagram
        </a>
        <span aria-hidden="true">·</span>
        <span aria-live="polite">{{ progressText }}</span>
      </p>
    </header>

    <MediaCollection layout="grid">
      <SearchResultCard
        v-for="t in titles"
        :key="t.tmdbId"
        :title="t.title"
        :media-type="t.mediaType"
        :poster-path="t.posterPath"
        :release-date="t.releaseDate"
        :vote-average="t.voteAverage"
        :slug="t.slug"
        :media="t"
        :tracked="t.status !== null"
        :tracked-label="statusLabel(t.status)"
        @tracked-change="setSeen(t.tmdbId, $event)"
      >
        <template v-if="t.quote" #note>
          <blockquote class="text-xs leading-relaxed text-fg-muted">“{{ t.quote }}”</blockquote>
        </template>
      </SearchResultCard>
    </MediaCollection>
  </main>
</template>
