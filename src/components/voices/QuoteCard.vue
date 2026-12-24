<script setup lang="ts">
import { onBeforeUnmount } from "vue";
import type { Quote } from "@/domain/voices/quotes";
import { useClip } from "@/composables/useClipPlayer";
import { postUrlAt, timestampText } from "@/shared/voices";
import ClipButton from "./ClipButton.vue";
import SpeakerFace from "./SpeakerFace.vue";
import SpokenLines from "./SpokenLines.vue";

const props = defineProps<{
  quote: Quote;
  /** The post on its own site, which the quote's time links to. */
  postUrl: string;
  language: string;
}>();

const { state, progress, toggle, pause } = useClip(props.quote.audio ?? "");

onBeforeUnmount(pause);
</script>

<template>
  <article class="flex gap-4">
    <SpeakerFace v-if="quote.speaker" :speaker="quote.speaker" :progress="progress" />

    <div class="flex min-w-0 flex-1 flex-col gap-3">
      <header v-if="quote.speaker || quote.context" class="flex flex-col gap-1">
        <h4 v-if="quote.speaker" class="text-sm text-fg">{{ quote.speaker.name }}</h4>
        <p v-if="quote.context" :lang="language" class="font-sans text-sm text-fg-subtle">
          {{ quote.context }}
        </p>
      </header>

      <SpokenLines v-if="quote.before.length" :lines="quote.before" :language="language" />
      <blockquote
        :lang="language"
        class="max-w-prose text-pretty font-sans text-lg leading-snug text-fg"
      >
        “{{ quote.text }}”
      </blockquote>
      <SpokenLines v-if="quote.after.length" :lines="quote.after" :language="language" />

      <footer
        v-if="quote.audio || quote.startsAtSeconds !== null"
        class="flex flex-wrap items-center gap-x-4 gap-y-1"
      >
        <ClipButton
          v-if="quote.audio"
          :state="state"
          :speaker-name="quote.speaker?.name"
          @click="toggle"
        />
        <a
          v-if="quote.startsAtSeconds !== null"
          :href="postUrlAt(postUrl, quote.startsAtSeconds)"
          class="inline-flex min-h-11 items-center rounded text-xs text-fg-muted transition-colors hover:text-accent focus-ring sm:min-h-0"
        >
          in the episode at {{ timestampText(quote.startsAtSeconds) }}
        </a>
        <p v-if="state === 'failed'" role="status" class="text-xs text-fg-muted">
          the clip did not load
        </p>
      </footer>
    </div>
  </article>
</template>
