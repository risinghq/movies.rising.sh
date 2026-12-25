<script setup lang="ts">
import { Link } from "@void/vue";
import type { TalkingVoice } from "@/domain/voices/voices";
import { isHeard, mainText } from "@/shared/spoken-words";
import { postUrlAt } from "@/shared/voices";
import PostDetails from "./PostDetails.vue";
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
          <PostDetails
            :starts-at-seconds="mention.startsAtSeconds"
            :featuring="mention.featuring"
            :published-by="mention.publishedBy"
            :published-on="mention.publishedOn"
          />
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
