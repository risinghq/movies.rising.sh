<script setup lang="ts">
import type { TalkingVoice } from "@/domain/voices/voices";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import SideRow from "@/components/ui/SideRow.vue";
import { isHeard, mainText } from "@/shared/spoken-words";
import { postUrlAt } from "@/shared/voices";
import PostDetails from "./PostDetails.vue";
import Conversation from "@/islands/Conversation.vue";
import { Island } from "@/pages-runtime/Island";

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
  <section class="flex flex-col gap-4">
    <SectionTitle>
      <a :href="`/voices/${voice.slug}`" class="detail-link">{{ voice.name }}</a>
    </SectionTitle>

    <ul class="divide-y divide-border border-t border-border">
      <li v-for="mention in voice.mentions" :key="mention.postId">
        <SideRow>
          <h3 class="font-mono text-lg font-medium leading-snug">
            <a
              :href="postHref(mention)"
              class="rounded text-fg transition-colors hover:text-accent focus-ring"
            >
              {{ mention.postTitle }}
            </a>
          </h3>
          <PostDetails
            :starts-at-seconds="mention.startsAtSeconds"
            :lineup="mention.lineup"
            :published-by="mention.publishedBy"
            :published-on="mention.publishedOn"
          />

          <template v-if="mention.quotes.length" #content>
            <div class="flex min-w-0 flex-col gap-6">
              <Island
                :of="Conversation"
                v-if="mention.quotes.some(isHeard)"
                :quotes="mention.quotes.filter(isHeard)"
                :film="{ title: film.title, posterPath: film.posterPath }"
                :post-url="mention.url"
                :language="voice.language"
              />
              <template v-for="quote in mention.quotes" :key="quote.id">
                <blockquote
                  v-if="!isHeard(quote)"
                  :lang="voice.language"
                  class="max-w-prose text-pretty font-sans text-lg leading-normal text-fg md:text-xl"
                >
                  “{{ mainText(quote.lines) }}”
                </blockquote>
              </template>
            </div>
          </template>
        </SideRow>
      </li>
    </ul>
  </section>
</template>
