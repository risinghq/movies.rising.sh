<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { Props } from "./[slug].server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import ChipGroup from "@/components/ui/ChipGroup.vue";
import MentionCard from "@/components/voices/MentionCard.vue";
import PostTitles from "@/components/voices/PostTitles.vue";
import VoicePager from "@/components/voices/VoicePager.vue";
import { slugify } from "@/shared/slug";
import { countText, type PostFilter } from "@/shared/voices";

const props = defineProps<Props>();

// A person's posts are lists of films, so "episode" names a show's posts only.
const isShow = computed(() => props.voice.kind === "show");
// A show that mostly covers one film an episode reads as one grid, not a page of headings.
const oneGrid = computed(() => isShow.value && props.voice.titleCount < props.voice.postCount * 2);

const origin = computed(() => {
  const { personTmdbId, name, url } = props.voice;
  return personTmdbId === null
    ? { href: url, label: isShow.value ? "channel" : "profile" }
    : { href: `/person/${slugify(name, personTmdbId)}`, label: "filmography" };
});

function pageHref(filter: PostFilter, page: number) {
  const query = new URLSearchParams();
  if (filter === "ready") query.set("show", "ready");
  if (page > 1) query.set("page", String(page));
  const path = `/voices/${props.voice.slug}`;
  return query.size ? `${path}?${query}` : path;
}

const progressText = computed(() => {
  const titles = countText(props.voice.titleCount, "title");
  return props.progress ? `${props.progress.seenCount} of ${titles} seen` : titles;
});

const filters = computed(() => {
  if (!isShow.value || !props.progress) return [];
  return [
    { value: "all" as const, label: "all episodes", href: pageHref("all", 1) },
    {
      value: "ready" as const,
      label: "seen every title",
      count: props.progress.readyCount,
      href: pageHref("ready", 1),
    },
  ];
});
</script>

<template>
  <main class="container w-full flex-1 flex flex-col gap-8 py-8 font-mono sm:py-12">
    <header class="flex flex-col gap-2">
      <Link href="/explore" class="self-start text-xs quiet-link rounded">explore</Link>
      <h1 class="text-xl font-semibold leading-tight text-fg sm:text-[1.75rem]">
        {{ voice.name }}
      </h1>
      <p class="max-w-prose text-sm text-fg-muted">{{ voice.about }}</p>
      <p class="flex flex-wrap gap-x-2 text-xs text-fg-subtle">
        <span>{{ progressText }}</span>
        <span aria-hidden="true">·</span>
        <a :href="origin.href" class="quiet-link rounded underline underline-offset-2">
          {{ origin.label }}
        </a>
      </p>
      <ChipGroup
        v-if="filters.length"
        :model-value="filter"
        label="episodes"
        :options="filters"
        class="mt-2 -ml-2.5"
      />
    </header>

    <p v-if="posts.length === 0" class="text-sm text-fg-muted">
      no episode yet whose titles you have all seen.
      <Link :href="pageHref('all', 1)" class="text-accent hover:underline">show all episodes</Link>
    </p>

    <MediaCollection v-else-if="oneGrid" layout="grid">
      <template v-for="post in posts" :key="post.id">
        <MentionCard
          v-for="mention in post.titles"
          :key="mention.mediaId"
          :post="post"
          :mention="mention"
          captioned
        />
      </template>
    </MediaCollection>

    <template v-else>
      <PostTitles v-for="post in posts" :key="post.id" :post="post" />
    </template>

    <VoicePager
      v-if="pageCount > 1"
      :page="page"
      :page-count="pageCount"
      :href="(target) => pageHref(filter, target)"
    />
  </main>
</template>
