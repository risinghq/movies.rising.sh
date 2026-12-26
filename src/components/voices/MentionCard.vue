<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { Props as VoicePage } from "../../../pages/voices/[slug]/index.server";
import SearchResultCard from "@/components/media/SearchResultCard.vue";
import { trackedText } from "@/shared/library-status";
import { postUrlAt, timestampText } from "@/shared/voices";

type VoicePost = VoicePage["posts"][number];

const props = defineProps<{
  post: Pick<VoicePost, "title" | "url" | "slug">;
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

const talkHref = computed(() => {
  const { quote, slug } = props.mention;
  // A post with a page of its own plays its quotes there.
  return quote && slug && !props.post.slug ? `/media/${slug}/talk` : null;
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
    <template v-if="linkText || talkHref" #note>
      <p class="flex flex-wrap gap-x-3 gap-y-1 text-[0.7rem] leading-snug text-fg-muted">
        <a
          v-if="linkText"
          :href="postUrlAt(post.url, mention.startsAtSeconds)"
          class="line-clamp-3 rounded transition-colors hover:text-accent focus-ring"
        >
          {{ linkText }}
        </a>
        <Link
          v-if="talkHref"
          :href="talkHref"
          class="inline-flex items-center gap-1 rounded text-accent hover:underline underline-offset-3 focus-ring"
        >
          <span class="i-lucide:quote size-3" aria-hidden="true" />
          quote
        </Link>
      </p>
    </template>
  </SearchResultCard>
</template>
