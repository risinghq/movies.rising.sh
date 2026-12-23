<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import { tmdbImage } from "@/shared/tmdb-image";

const props = defineProps<{
  list: {
    slug: string;
    name: string;
    sourceName: string;
    posterPaths: string[];
    titleCount: number;
    seenCount: number;
  };
  signedIn: boolean;
}>();

const countText = computed(() =>
  props.signedIn
    ? `${props.list.seenCount} of ${props.list.titleCount} seen`
    : `${props.list.titleCount} films`,
);
</script>

<template>
  <Link
    :href="`/lists/${list.slug}`"
    class="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-bg-subtle no-underline transition-colors hover:border-border-hover focus-ring"
  >
    <div class="grid grid-cols-4">
      <img
        v-for="path in list.posterPaths"
        :key="path"
        :src="tmdbImage(path, 'w342')"
        alt=""
        loading="lazy"
        decoding="async"
        class="aspect-2/3 w-full object-cover"
      />
    </div>
    <div class="flex flex-1 flex-col gap-1.5 p-3.5">
      <h2 class="text-sm leading-snug text-fg group-hover:text-accent transition-colors">
        {{ list.name }}
      </h2>
      <p class="mt-auto flex justify-between gap-3 text-xs text-fg-subtle">
        <span class="truncate">{{ list.sourceName }}</span>
        <span class="flex-none">{{ countText }}</span>
      </p>
    </div>
  </Link>
</template>
