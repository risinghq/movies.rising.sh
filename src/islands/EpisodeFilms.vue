<script setup lang="ts">
import { computed, ref } from "vue";
import type { Props as PostPage } from "../../pages/voices/[slug]/[post].server";
import PostFilm from "@/components/voices/PostFilm.vue";

/** The films of an episode. One that ends offers the next that has quotes. */
const props = defineProps<{
  titles: PostPage["titles"];
  postUrl: string;
  language: string;
}>();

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
</script>

<template>
  <div class="flex flex-col gap-14">
    <PostFilm
      v-for="title in titles"
      :key="title.mediaId"
      ref="films"
      :title="title"
      :post-url="postUrl"
      :language="language"
      :next-film="quotedTitleAfter(title.mediaId)?.title"
      @next="playFilmAfter(title.mediaId)"
    />
  </div>
</template>
