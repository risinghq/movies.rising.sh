<script setup lang="ts">
import { computed } from "vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import PageSection from "@/components/ui/PageSection.vue";
import type { UnnamedPost } from "@/domain/voices/line-names";
import { countText } from "@/shared/voices";
import type { Props } from "./index.server";

const props = defineProps<Props>();

const shows = computed(() => {
  const byShow = Map.groupBy(props.posts, (post) => post.voice.name);
  return [...byShow].map(([name, posts]) => ({ name, posts, hint: unnamedText(posts) }));
});

function unnamedText(posts: readonly UnnamedPost[]) {
  const lines = posts.reduce((sum, post) => sum + post.unnamed, 0);
  return `${countText(lines, "line")} without a name`;
}
</script>

<template>
  <main class="page-shell">
    <PageHeader title="who is talking" />

    <p v-if="shows.length === 0" class="font-mono text-sm text-fg-muted">every line has a name</p>

    <div v-else class="flex max-w-3xl flex-col gap-10">
      <PageSection v-for="show in shows" :key="show.name" :title="show.name" :hint="show.hint">
        <ul class="divide-y divide-border font-mono text-sm">
          <li v-for="post in show.posts" :key="post.slug">
            <a
              :href="`/admin/talk/${post.voice.slug}/${post.slug}`"
              class="quiet-link flex min-h-11 items-center justify-between gap-4 rounded py-2"
            >
              <span class="min-w-0 break-words">{{ post.title }}</span>
              <span class="tabular-nums">{{ post.unnamed }}</span>
            </a>
          </li>
        </ul>
      </PageSection>
    </div>
  </main>
</template>
