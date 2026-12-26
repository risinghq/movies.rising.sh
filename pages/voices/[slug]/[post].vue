<script setup lang="ts">
import { computed, ref } from "vue";
import { Link } from "@void/vue";
import type { Props } from "./[post].server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import HostList from "@/components/voices/HostList.vue";
import MentionCard from "@/components/voices/MentionCard.vue";
import PostFilm from "@/components/voices/PostFilm.vue";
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
    props.post.publishedOn,
  ]
    .filter(Boolean)
    .join(" · "),
);
</script>

<template>
  <main class="container flex flex-1 flex-col gap-10 pt-4 pb-10 font-mono sm:pt-8 sm:pb-16">
    <header class="flex flex-col gap-1.5 sm:gap-2">
      <Link :href="`/voices/${voice.slug}`" class="self-start text-xs quiet-link rounded">
        {{ voice.name }}
      </Link>
      <PageTitle>{{ post.title }}</PageTitle>
      <p class="flex flex-wrap gap-x-2 text-xs text-fg-subtle">
        <span>{{ details }}</span>
        <span aria-hidden="true">·</span>
        <a :href="post.url" class="quiet-link rounded underline underline-offset-2">
          full episode
        </a>
      </p>
      <HostList v-if="hosts.length" :hosts="hosts" label="who was there" />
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
