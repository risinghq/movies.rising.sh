<script setup lang="ts">
import { ref } from "vue";
import type { Props } from "./index.server";
import { Link, useRouter } from "@void/vue";
import ImportInvite from "@/components/import/ImportInvite.vue";
import MediaCollection from "@/components/media/MediaCollection.vue";
import ContinueCard from "@/components/media/ContinueCard.vue";
import LibraryBrowser from "@/components/media/LibraryBrowser.vue";
import VoiceRows from "@/components/voices/VoiceRows.vue";

const props = defineProps<Props>();
const router = useRouter();

const homeQuery = ref("");
function goHomeSearch() {
  const q = homeQuery.value.trim();
  void router.visit(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
}
</script>

<template>
  <main v-if="props.user" class="container flex flex-col gap-12 py-8 sm:py-12">
    <section
      v-if="props.rotation.length"
      class="flex flex-col gap-5 motion-safe:animate-slide-up animate-fill-both"
    >
      <h2 class="text-base font-mono text-fg">continue watching</h2>
      <MediaCollection layout="grid">
        <ContinueCard
          v-for="item in props.rotation"
          :key="item.id"
          :media-id="item.media.id"
          :title="item.media.title"
          :slug="item.media.slug"
          :media-type="item.media.mediaType"
          :poster-path="item.media.posterPath"
          :release-date="item.media.releaseDate"
          :vote-average="item.media.voteAverage"
          :watched-episode-count="item.watchedEpisodeCount"
          :aired-episode-count="item.airedEpisodeCount"
        />
      </MediaCollection>
    </section>

    <ImportInvite
      v-if="props.entries.length === 0"
      class="motion-safe:animate-slide-up animate-fill-both"
    />

    <LibraryBrowser
      v-else
      class="motion-safe:animate-slide-up animate-fill-both"
      style="animation-delay: 0.05s"
      :entries="props.entries"
      :rating-system="props.ratingSystem"
    />
  </main>

  <main v-else class="flex-1 flex flex-col">
    <section
      class="relative container min-h-[calc(100dvh-3.5rem)] flex flex-col items-center justify-center text-center pt-20 pb-8 motion-safe:animate-slide-up animate-fill-both"
    >
      <h1 class="text-4xl sm:text-5xl font-mono font-bold tracking-tight text-fg">
        track what you <span class="text-accent">watch</span>
      </h1>

      <p class="mt-4 max-w-md text-base sm:text-lg text-fg-muted">
        search any film or show, log episodes, and keep a personal history of everything you've
        seen.
      </p>

      <div role="search" class="mt-8 w-full max-w-xl">
        <form role="search" class="relative" @submit.prevent="goHomeSearch">
          <div class="search-box group relative flex items-center">
            <kbd
              class="absolute inset-is-4 font-mono text-lg text-fg-subtle pointer-events-none transition-colors duration-200 group-focus-within:text-accent z-1"
              aria-hidden="true"
              >/</kbd
            >
            <input
              v-model="homeQuery"
              type="search"
              name="q"
              placeholder="search titles..."
              aria-label="search titles"
              class="appearance-none w-full bg-bg-subtle border border-border rounded-xl font-mono text-base leading-[1.4] ps-9 pe-28 py-4 text-fg placeholder:text-fg-subtle transition-[border-color,outline-color] duration-300 hover:border-fg-subtle outline-2 outline-transparent outline-offset-2 focus:border-accent focus-visible:outline-accent/70"
            />
            <button
              type="submit"
              class="absolute inset-ie-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-2 rounded-lg bg-fg px-3.5 py-2 text-sm font-mono text-bg transition-colors hover:bg-fg/50 focus-ring"
            >
              <span class="i-lucide:search w-4 h-4" aria-hidden="true" />
              <span class="sr-only sm:not-sr-only">search</span>
            </button>
          </div>
        </form>
      </div>
    </section>

    <section
      v-if="voices.length > 0"
      class="border-t border-border py-16 sm:py-24 bg-bg-subtle/10 font-mono"
    >
      <div
        class="container flex flex-col gap-6 motion-safe:animate-slide-up animate-fill-both"
        style="animation-delay: 0.1s"
      >
        <div class="flex-split">
          <h2 class="text-base text-fg-muted">find your next film</h2>
          <Link href="/explore" class="text-xs quiet-link rounded">explore all</Link>
        </div>
        <VoiceRows :voices="voices" />
      </div>
    </section>
  </main>
</template>
