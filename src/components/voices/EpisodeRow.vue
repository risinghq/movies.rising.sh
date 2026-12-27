<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { ListedPost } from "@/read-models/voice-page";
import { countText } from "@/shared/voices";
import MentionCard from "./MentionCard.vue";
import PersonFaces from "./PersonFaces.vue";
import PostDetails from "./PostDetails.vue";
import PosterRow from "./PosterRow.vue";

const props = defineProps<{ voiceSlug: string; post: ListedPost }>();

const FILMS = 6;

const pageHref = computed(() =>
  props.post.slug ? `/voices/${props.voiceSlug}/${props.post.slug}` : null,
);
// Without a page of its own, the row is the only place that lists every film.
const films = computed(() =>
  pageHref.value ? props.post.titles.slice(0, FILMS) : props.post.titles,
);

const counts = computed(() => {
  const { titles } = props.post;
  const seen = titles.filter((title) => title.status === "completed").length;
  const count = countText(titles.length, "title");
  return seen > 0 ? `${seen} of ${count} seen` : count;
});
</script>

<template>
  <PosterRow :label="`films in ${post.title}`">
    <h3 class="font-mono text-base font-medium leading-snug">
      <component
        :is="pageHref ? Link : 'a'"
        :href="pageHref ?? post.url"
        class="rounded text-fg transition-colors hover:text-accent focus-ring"
      >
        {{ post.title }}
      </component>
    </h3>
    <PostDetails
      :lineup="post.lineup"
      :published-by="post.publishedBy"
      :published-on="post.publishedOn"
    />
    <PersonFaces
      v-if="post.people.length"
      :people="post.people"
      label="who was there"
      class="mt-1"
    />
    <Link
      v-if="pageHref"
      :href="pageHref"
      class="accent-link inline-flex min-h-11 items-center sm:min-h-6"
    >
      {{ counts }}
    </Link>
    <p v-else class="font-mono text-xs text-fg-subtle">{{ counts }}</p>

    <template #films>
      <li v-for="mention in films" :key="mention.mediaId">
        <MentionCard :post="post" :mention="mention" />
      </li>
    </template>
  </PosterRow>
</template>
