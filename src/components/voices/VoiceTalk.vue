<script setup lang="ts">
import { Link } from "@void/vue";
import type { TalkingVoice } from "@/domain/voices/voices";
import { postUrlAt, timestampText } from "@/shared/voices";

defineProps<{ voice: TalkingVoice }>();

function detailsText(mention: TalkingVoice["mentions"][number]) {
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
      <li v-for="mention in voice.mentions" :key="mention.postId" class="flex flex-col gap-1 py-3">
        <a
          :href="postUrlAt(mention.url, mention.startsAtSeconds)"
          class="self-start rounded text-sm text-fg-muted hover:text-accent transition-colors focus-ring"
        >
          {{ mention.postTitle }}
        </a>
        <p v-if="mention.quote" class="max-w-prose text-sm leading-relaxed text-fg">
          “{{ mention.quote }}”
        </p>
        <p v-if="detailsText(mention)" class="text-xs text-fg-subtle">{{ detailsText(mention) }}</p>
      </li>
    </ul>
  </section>
</template>
