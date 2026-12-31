<script setup lang="ts">
import { computed } from "vue";
import type { Props as VoicePage } from "../../../pages/voices/[slug]/index.server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import MentionCard from "./MentionCard.vue";
import PostDetails from "./PostDetails.vue";

/** A person's list: one long grid, where a show has a row for each episode. */
const props = defineProps<{ post: VoicePage["posts"][number] }>();

const href = computed(() => {
  const { slug, voiceSlug, url } = props.post;
  return slug ? `/voices/${voiceSlug}/${slug}` : url;
});
</script>

<template>
  <section class="flex flex-col gap-4">
    <header class="flex flex-col gap-1">
      <SectionTitle>
        <a :href="href" class="rounded transition-colors hover:text-accent focus-ring">
          {{ post.title }}
        </a>
      </SectionTitle>
      <PostDetails
        :lineup="post.lineup"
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
