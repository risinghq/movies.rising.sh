<script setup lang="ts">
import { Link } from "@void/vue";
import type { SoundtrackClip } from "./story-music";
import StoryShare from "./StoryShare.vue";
import type { StorySlide } from "./story";

defineProps<{
  slide: StorySlide;
  tint: string;
  teaser: boolean;
  atEnd: boolean;
  nowPlaying: SoundtrackClip | null;
  overviewHref: string;
  shareUrl: string | null;
  shareFooter: string;
}>();
</script>

<template>
  <footer
    class="relative z-30 flex flex-wrap items-center justify-center gap-2 px-4 pb-6 text-xs font-mono"
  >
    <span v-if="teaser" class="py-2 text-white/40">pick one, or tap to reveal</span>
    <template v-else>
      <a
        v-if="nowPlaying"
        :href="nowPlaying.link"
        target="_blank"
        rel="noopener"
        class="max-w-full truncate rounded-full bg-white/10 px-3 py-2 text-white/80"
      >
        ♪ {{ nowPlaying.track }} · {{ nowPlaying.artist }}
      </a>
      <StoryShare
        v-if="shareUrl"
        :slide="slide"
        :tint="tint"
        :url="shareUrl"
        :footer="shareFooter"
      />
      <Link
        v-if="atEnd"
        :href="overviewHref"
        class="rounded-full border px-4 py-2"
        :style="{ borderColor: tint, color: tint }"
      >
        see everything →
      </Link>
      <span v-else-if="!shareUrl" class="py-2 text-white/40">tap or use ← →</span>
    </template>
  </footer>
</template>
