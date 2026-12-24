<script setup lang="ts">
import { Link } from "@void/vue";
import type { TalkingVoice } from "@/domain/voices/voices";
import { postUrlAt, timestampText } from "@/shared/voices";
import QuoteCard from "./QuoteCard.vue";

const props = defineProps<{ voice: TalkingVoice }>();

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
        <QuoteCard
          v-for="quote in mention.quotes"
          :key="quote.id"
          :quote="quote"
          :post-url="mention.url"
          :language="voice.language"
        />
      </li>
    </ul>
  </section>
</template>
