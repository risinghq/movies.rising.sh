<script setup lang="ts">
import { computed } from "vue";
import type { Props as VoicePage } from "../../../pages/voices/[slug]/index.server";
import MediaCollection from "@/components/media/MediaCollection.vue";
import MentionCard from "./MentionCard.vue";

const props = defineProps<{ post: VoicePage["posts"][number] }>();

const details = computed(() =>
  [
    props.post.featuring,
    props.post.publishedBy ? `on ${props.post.publishedBy}` : null,
    props.post.publishedOn,
  ].filter(Boolean),
);
</script>

<template>
  <section class="flex flex-col gap-3">
    <header class="flex flex-col gap-1">
      <h2 class="text-sm leading-snug">
        <a :href="post.url" class="rounded text-fg hover:text-accent transition-colors focus-ring">
          {{ post.title }}
        </a>
      </h2>
      <p v-if="details.length" class="text-xs text-fg-subtle">{{ details.join(" · ") }}</p>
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
