<script setup lang="ts">
import { computed, ref } from "vue";
import { Link } from "@void/vue";
import type { Props } from "./[post].server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import MentionCard from "@/components/voices/MentionCard.vue";
import PersonList from "@/components/voices/PersonList.vue";
import PostFilm from "@/components/voices/PostFilm.vue";
import { dayText } from "@/shared/dates";
import { countText, minutesText } from "@/shared/voices";

const props = defineProps<Props>();

const films = ref<InstanceType<typeof PostFilm>[]>([]);
const quotedTitles = computed(() => props.titles.filter((title) => title.quotes.length > 0));

function quotedTitleAfter(mediaId: string) {
  const position = quotedTitles.value.findIndex((title) => title.mediaId === mediaId);
  return position < 0 ? undefined : quotedTitles.value[position + 1];
}

function playFilmAfter(mediaId: string) {
  const next = quotedTitleAfter(mediaId);
  films.value.find((film) => film.$props.title.mediaId === next?.mediaId)?.play();
}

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
      <Link :href="`/voices/${voice.slug}`" class="self-start text-xs quiet-link rounded">
        {{ voice.name }}
      </Link>
      <PageTitle>{{ post.title }}</PageTitle>
      <p class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle">
        <span>{{ details }}</span>
        <a :href="post.url" class="quiet-link rounded underline underline-offset-2">
          full episode
        </a>
      </p>
      <PersonList v-if="people.length" :people="people" label="who was there" />
    </header>

    <div v-if="quotedTitles.length" class="flex flex-col gap-14">
      <PostFilm
        v-for="title in titles"
        ref="films"
        :key="title.mediaId"
        :title="title"
        :post-url="post.url"
        :language="voice.language"
        :next-film="quotedTitleAfter(title.mediaId)?.title"
        @next="playFilmAfter(title.mediaId)"
      />
    </div>

    <MediaCollection v-else layout="grid">
      <MentionCard v-for="title in titles" :key="title.mediaId" :post="post" :mention="title" />
    </MediaCollection>
  </main>
</template>
