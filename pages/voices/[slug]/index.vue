<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./index.server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import ChipGroup from "@/components/ui/ChipGroup.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import EpisodeRow from "@/components/voices/EpisodeRow.vue";
import GuestGrid from "@/components/voices/GuestGrid.vue";
import MadeFilms from "@/components/voices/MadeFilms.vue";
import MentionCard from "@/components/voices/MentionCard.vue";
import OpinionReel from "@/islands/OpinionReel.vue";
import { Island } from "@/pages-runtime/Island";
import PersonList from "@/components/voices/PersonList.vue";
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
  if (filter !== "all") query.set("show", filter);
  if (page > 1) query.set("page", String(page));
  const path = `/voices/${props.voice.slug}`;
  return query.size ? `${path}?${query}` : path;
}

const progressText = computed(() => {
  const titles = countText(props.voice.titleCount, "title");
  return props.progress ? `${props.progress.seenCount} of ${titles} seen` : titles;
});

const filters = computed(() => {
  if (!isShow.value) return [];
  const { quotedCount, progress } = props;
  const narrower = [
    {
      value: "quoted" as const,
      label: "with quotes",
      count: quotedCount,
      isOffered: quotedCount > 0 && quotedCount < props.voice.postCount,
    },
    {
      value: "ready" as const,
      label: "seen every title",
      count: progress?.readyCount,
      isOffered: progress !== null && progress.readyCount > 0,
    },
  ].filter((option) => option.isOffered);
  if (narrower.length === 0) return [];
  return [{ value: "all" as const, label: "all episodes" }, ...narrower].map((option) => ({
    ...option,
    href: pageHref(option.value, 1),
  }));
});
</script>

<template>
  <main class="page-shell font-mono">
    <header class="flex flex-col gap-1.5 sm:gap-2">
      <a href="/explore" class="self-start text-xs quiet-link rounded">explore</a>
      <PageTitle>{{ voice.name }}</PageTitle>
      <p class="max-w-prose font-sans text-sm leading-relaxed text-fg-muted text-pretty">
        {{ voice.about }}
      </p>
      <p class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle">
        <span>{{ progressText }}</span>
        <a :href="origin.href" class="quiet-link rounded underline underline-offset-2">
          {{ origin.label }}
        </a>
      </p>
      <PersonList v-if="hosts.length" :people="hosts" label="hosts" class="mt-1" />
    </header>

    <section v-if="opinions.length" class="flex flex-col gap-4">
      <SectionTitle>what they say</SectionTitle>
      <div class="[container-type:inline-size] overflow-hidden rounded-xl">
        <Island :of="OpinionReel" :opinions="opinions" />
      </div>
    </section>

    <MadeFilms v-if="made.length" :titles="made" />

    <GuestGrid v-if="guests.length" :guests="guests" />

    <section v-if="isShow" class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <SectionTitle>episodes</SectionTitle>
        <ChipGroup
          v-if="filters.length"
          :model-value="filter"
          label="episodes"
          :options="filters"
          class="-mx-2.5 flex-wrap"
        />
      </div>

      <EmptyState
        v-if="posts.length === 0"
        icon="i-lucide:list-filter"
        title="no episode yet whose titles you have all seen"
      >
        <template #actions>
          <ButtonLink :href="pageHref('all', 1)">show all episodes</ButtonLink>
        </template>
      </EmptyState>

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

      <ul v-else class="flex flex-col divide-y divide-border border-y border-border">
        <li v-for="post in posts" :key="post.id">
          <EpisodeRow :voice-slug="voice.slug" :post="post" />
        </li>
      </ul>
    </section>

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
