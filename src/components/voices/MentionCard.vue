<script setup lang="ts">
import { computed } from "vue";
import type { Props as VoicePage } from "../../../pages/voices/[slug].server";
import SearchResultCard from "@/components/media/SearchResultCard.vue";
import { LIBRARY_STATUS_LABELS } from "@/shared/library-status";
import { postUrlAt, timestampText } from "@/shared/voices";

type VoicePost = VoicePage["posts"][number];

const props = defineProps<{
  post: VoicePost;
  mention: VoicePost["titles"][number];
  /** Names the post under the title, where no heading above the card does. */
  captioned?: boolean;
}>();

const statusLabel = computed(() => {
  const { status } = props.mention;
  if (!status) return undefined;
  return status === "completed" ? "watched" : LIBRARY_STATUS_LABELS[status];
});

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
    :tracked-label="statusLabel"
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
