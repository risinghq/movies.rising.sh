<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { Props } from "./[post].server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import MentionCard from "@/components/voices/MentionCard.vue";
import PostFilm from "@/components/voices/PostFilm.vue";
import PostShelf from "@/components/voices/PostShelf.vue";
import { countText, minutesText } from "@/shared/voices";

const props = defineProps<Props>();

const hasQuotes = computed(() => props.titles.some((title) => title.quotes.length > 0));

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
  <main class="container w-full flex-1 flex flex-col gap-10 py-8 font-mono sm:py-12">
    <header class="flex flex-col gap-3">
      <Link :href="`/voices/${voice.slug}`" class="self-start text-xs quiet-link rounded">
        {{ voice.name }}
      </Link>
      <h1 class="text-xl font-semibold leading-tight text-fg sm:text-[1.75rem]">
        {{ post.title }}
      </h1>
      <p class="flex flex-wrap gap-x-2 text-xs text-fg-subtle">
        <span>{{ details }}</span>
        <span aria-hidden="true">·</span>
        <a :href="post.url" class="quiet-link rounded underline underline-offset-2">
          full episode
        </a>
      </p>
      <ul v-if="hosts.length" aria-label="who was there" class="flex flex-wrap gap-x-5 gap-y-2">
        <li
          v-for="host in hosts"
          :key="host.name"
          class="flex items-center gap-2 text-xs text-fg-muted"
        >
          <img :src="host.face" alt="" width="32" height="32" class="size-8 rounded-full" />
          {{ host.name }}
        </li>
      </ul>
    </header>

    <template v-if="hasQuotes">
      <PostShelf :titles="titles" />
      <div class="flex flex-col gap-14">
        <PostFilm
          v-for="title in titles"
          :key="title.mediaId"
          :title="title"
          :post-url="post.url"
          :language="voice.language"
        />
      </div>
    </template>

    <MediaCollection v-else layout="grid">
      <MentionCard v-for="title in titles" :key="title.mediaId" :post="post" :mention="title" />
    </MediaCollection>
  </main>
</template>
