<script setup lang="ts">
import type { Props as VoicePage } from "../../../pages/voices/[slug]/index.server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import MentionCard from "./MentionCard.vue";
import PostDetails from "./PostDetails.vue";

/** A person's list: one long grid, where a show has a row for each episode. */
defineProps<{ post: VoicePage["posts"][number] }>();
</script>

<template>
  <section class="flex flex-col gap-4">
    <header class="flex flex-col gap-1">
      <SectionTitle>
        <a :href="post.url" class="rounded transition-colors hover:text-accent focus-ring">
          {{ post.title }}
        </a>
      </SectionTitle>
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
