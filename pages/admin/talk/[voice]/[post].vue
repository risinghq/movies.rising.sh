<script setup lang="ts">
import PageTitle from "@/components/ui/PageTitle.vue";
import LineNaming from "@/islands/LineNaming.vue";
import { Island } from "@/pages-runtime/Island";
import type { Props } from "./[post].server";

defineProps<Props>();
</script>

<template>
  <main class="page-shell">
    <header class="flex flex-col gap-1.5 font-mono sm:gap-2">
      <a href="/admin/talk" class="quiet-link self-start rounded text-xs">who is talking</a>
      <PageTitle>{{ post.title }}</PageTitle>
      <a :href="`/voices/${voice.slug}/${post.slug}`" class="quiet-link self-start rounded text-xs">
        {{ voice.name }}
      </a>
    </header>

    <Island
      :of="LineNaming"
      :voice="voice"
      :post-slug="post.slug"
      :cast="cast"
      :passages="passages"
      :next="next"
    />
  </main>
</template>
