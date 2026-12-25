<script setup lang="ts">
import { computed } from "vue";
import type { Props as VoicePage } from "../../../pages/voices/[slug]/index.server";
import SearchResultCard from "@/components/media/SearchResultCard.vue";
import { trackedText } from "@/shared/library-status";
import { postUrlAt, timestampText } from "@/shared/voices";

type VoicePost = VoicePage["posts"][number];

const props = defineProps<{
  post: Pick<VoicePost, "title" | "url">;
  mention: Omit<VoicePost["titles"][number], "quote"> & { quote?: string | null };
  /** Names the post under the title, where no heading above the card does. */
  captioned?: boolean;
}>();

const linkText = computed(() => {
  const { title, startsAtSeconds } = props.mention;
  // An episode named after its film would repeat the title above it.
  if (props.captioned) return props.post.title.startsWith(title) ? "episode" : props.post.title;
  return startsAtSeconds === null ? null : `at ${timestampText(startsAtSeconds)}`;
});
</script>

<template>
  <SearchResultCard
    :title="mention.title"
    :media-type="mention.mediaType"
    :poster-path="mention.posterPath"
    :release-date="mention.releaseDate"
    :vote-average="mention.voteAverage"
    :slug="mention.slug"
    :media="mention.mediaId"
    :tracked="mention.status !== null"
    :tracked-label="trackedText(mention.status)"
  >
    <template v-if="mention.quote || linkText" #note>
      <blockquote v-if="mention.quote" class="text-xs leading-relaxed text-fg-muted">
        “{{ mention.quote }}”
      </blockquote>
      <a
        v-if="linkText"
        :href="postUrlAt(post.url, mention.startsAtSeconds)"
        class="self-start rounded text-xs text-fg-muted hover:text-accent transition-colors focus-ring"
      >
        {{ linkText }}
      </a>
    </template>
  </SearchResultCard>
</template>
