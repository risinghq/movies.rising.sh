<script setup lang="ts">
import type { Props as VoicePage } from "../../../pages/voices/[slug]/index.server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import MentionCard from "./MentionCard.vue";
import PostDetails from "./PostDetails.vue";

defineProps<{ post: VoicePage["posts"][number] }>();
</script>

<template>
  <section class="flex flex-col gap-3">
    <header class="flex flex-col gap-1">
      <h2 class="text-sm leading-snug">
        <a :href="post.url" class="rounded text-fg hover:text-accent transition-colors focus-ring">
          {{ post.title }}
        </a>
      </h2>
      <PostDetails
        :featuring="post.featuring"
        :published-by="post.publishedBy"
        :published-on="post.publishedOn"
      />
    </header>

    <MediaCollection layout="grid">
      <MentionCard
        v-for="mention in post.titles"
        :key="mention.mediaId"
        :post="post"
        :mention="mention"
      />
    </MediaCollection>
  </section>
</template>
