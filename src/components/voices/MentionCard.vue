<script setup lang="ts">
import { computed } from "vue";
import type { Props as VoicePage } from "../../../pages/voices/[slug]/index.server";
import MediaCard from "@/components/media/MediaCard.vue";
import StatusMark from "@/components/media/StatusMark.vue";
import TrackButton from "@/islands/TrackButton.vue";
import { Island } from "@/pages-runtime/Island";
import { postUrlAt, timestampText } from "@/shared/voices";

type VoicePost = VoicePage["posts"][number];

const props = defineProps<{
  post: Pick<VoicePost, "title" | "url" | "slug" | "voiceSlug" | "lineup">;
  mention: Omit<VoicePost["titles"][number], "quote"> & { quote?: string | null };
  /** Says which post it is and who talks, where no heading above the card does. */
  captioned?: boolean;
}>();

/** Who talks, or else the post's title unless it only repeats the film above it. */
function captionOf({ title, slug, lineup }: typeof props.post) {
  const speakers = lineup.map((part) => part.text).join("");
  if (speakers) return `${slug ? "hear" : "with"} ${speakers}`;
  return title.startsWith(props.mention.title) ? "episode" : title;
}

const link = computed(() => {
  const { post, mention, captioned } = props;
  const videoHref = postUrlAt(post.url, mention.startsAtSeconds);
  if (captioned) {
    const href = post.slug ? `/voices/${post.voiceSlug}/${post.slug}` : videoHref;
    return { href, text: captionOf(post) };
  }
  if (mention.startsAtSeconds === null) return null;
  return { href: videoHref, text: `at ${timestampText(mention.startsAtSeconds)}` };
});

const talkHref = computed(() => {
  const { quote, slug } = props.mention;
  // A post with a page of its own plays its quotes there.
  return quote && slug && !props.post.slug ? `/media/${slug}/talk` : null;
});
</script>

<template>
  <MediaCard
    :title="mention.title"
    :media-type="mention.mediaType"
    :poster-path="mention.posterPath"
    :release-date="mention.releaseDate"
    :vote-average="mention.voteAverage"
    :slug="mention.slug"
  >
    <template #action>
      <StatusMark v-if="mention.status" :status="mention.status" />
      <Island
        v-else
        :of="TrackButton"
        :title="mention.title"
        :media-type="mention.mediaType"
        :media="mention.mediaId"
      />
    </template>

    <template v-if="link || talkHref" #note>
      <p class="flex flex-wrap gap-x-3 gap-y-1 text-xs leading-snug text-fg-muted">
        <a
          v-if="link"
          :href="link.href"
          class="line-clamp-3 rounded transition-colors hover:text-accent focus-ring"
        >
          {{ link.text }}
        </a>
        <a v-if="talkHref" :href="talkHref" class="accent-link inline-flex items-center gap-1">
          <span class="i-lucide:quote size-3" aria-hidden="true" />
          quote
        </a>
      </p>
    </template>
  </MediaCard>
</template>
