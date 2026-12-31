<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./[post].server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import MentionCard from "@/components/voices/MentionCard.vue";
import PersonList from "@/components/voices/PersonList.vue";
import EpisodeFilms from "@/islands/EpisodeFilms.vue";
import { Island } from "@/pages-runtime/Island";
import { dayText } from "@/shared/dates";
import { countText, minutesText } from "@/shared/voices";

const props = defineProps<Props>();

const hasQuotes = computed(() => props.titles.some((title) => title.quotes.length > 0));

const details = computed(() =>
  [
    countText(props.titles.length, "title"),
    props.post.durationSeconds ? minutesText(props.post.durationSeconds) : null,
    props.post.publishedOn ? dayText(props.post.publishedOn) : null,
  ]
    .filter(Boolean)
    .join(" · "),
);
</script>

<template>
  <main class="page-shell font-mono">
    <header class="flex flex-col gap-1.5 sm:gap-2">
      <a :href="`/voices/${voice.slug}`" class="self-start text-xs quiet-link rounded">
        {{ voice.name }}
      </a>
      <PageTitle>{{ post.title }}</PageTitle>
      <p class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle">
        <span>{{ details }}</span>
        <a :href="post.url" class="quiet-link rounded underline underline-offset-2">
          {{ voice.kind === "show" ? "full episode" : "full video" }}
        </a>
      </p>
      <PersonList v-if="people.length" :people="people" label="who was there" />
    </header>

    <Island
      v-if="hasQuotes"
      :of="EpisodeFilms"
      :titles="titles"
      :post-url="post.url"
      :language="voice.language"
    />

    <MediaCollection v-else layout="grid">
      <MentionCard v-for="title in titles" :key="title.mediaId" :post="post" :mention="title" />
    </MediaCollection>
  </main>
</template>
