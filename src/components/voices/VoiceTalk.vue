<script setup lang="ts">
import { Link } from "@void/vue";
import type { TalkingVoice } from "@/domain/voices/voices";
import { isHeard, mainText } from "@/shared/spoken-words";
import { postUrlAt, timestampText } from "@/shared/voices";
import QuoteStage from "./QuoteStage.vue";

const props = defineProps<{
  voice: TalkingVoice;
  /** What they talk about. */
  film: { title: string; posterPath: string | null };
}>();

type Mention = TalkingVoice["mentions"][number];

function postHref(mention: Mention) {
  return mention.postSlug
    ? `/voices/${props.voice.slug}/${mention.postSlug}`
    : postUrlAt(mention.url, mention.startsAtSeconds);
}

function detailsText(mention: Mention) {
  return [
    mention.startsAtSeconds === null ? null : `at ${timestampText(mention.startsAtSeconds)}`,
    mention.featuring,
    mention.publishedBy ? `on ${mention.publishedBy}` : null,
    mention.publishedOn,
  ]
    .filter(Boolean)
    .join(" · ");
}
</script>

<template>
  <section class="flex flex-col gap-3">
    <h2 class="text-[0.9375rem] font-medium">
      <Link
        :href="`/voices/${voice.slug}`"
        class="rounded text-fg hover:text-accent transition-colors focus-ring"
      >
        {{ voice.name }}
      </Link>
    </h2>
    <ul class="flex flex-col divide-y divide-border border-y border-border">
      <li v-for="mention in voice.mentions" :key="mention.postId" class="flex flex-col gap-6 py-4">
        <div class="flex flex-col gap-1">
          <h3>
            <component
              :is="mention.postSlug ? Link : 'a'"
              :href="postHref(mention)"
              class="rounded text-sm text-fg-muted hover:text-accent transition-colors focus-ring"
            >
              {{ mention.postTitle }}
            </component>
          </h3>
          <p v-if="detailsText(mention)" class="text-xs text-fg-subtle">
            {{ detailsText(mention) }}
          </p>
        </div>
        <QuoteStage
          v-if="mention.quotes.some(isHeard)"
          :quotes="mention.quotes.filter(isHeard)"
          :film="film"
          :post-url="mention.url"
          :language="voice.language"
        />
        <template v-for="quote in mention.quotes" :key="quote.id">
          <blockquote
            v-if="!isHeard(quote)"
            :lang="voice.language"
            class="max-w-prose text-pretty font-sans text-lg leading-snug text-fg"
          >
            “{{ mainText(quote.lines) }}”
          </blockquote>
        </template>
      </li>
    </ul>
  </section>
</template>
