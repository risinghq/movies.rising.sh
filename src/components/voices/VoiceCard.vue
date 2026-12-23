<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { Voice } from "@/domain/voices/voices";
import { tmdbImage } from "@/shared/tmdb-image";
import { countText } from "@/shared/voices";

const props = defineProps<{ voice: Voice }>();

const counts = computed(() =>
  [
    countText(props.voice.titleCount, "title"),
    props.voice.kind === "show" ? countText(props.voice.postCount, "episode") : null,
  ]
    .filter(Boolean)
    .join(" · "),
);
</script>

<template>
  <Link
    :href="`/voices/${voice.slug}`"
    class="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-bg-subtle no-underline transition-colors hover:border-border-hover focus-ring"
  >
    <div class="grid grid-cols-4 bg-bg-elevated">
      <img
        v-for="path in voice.posterPaths"
        :key="path"
        :src="tmdbImage(path, 'w342')"
        alt=""
        loading="lazy"
        decoding="async"
        class="aspect-2/3 w-full object-cover"
      />
    </div>
    <div class="flex flex-1 flex-col gap-1.5 p-3.5 font-mono">
      <h3 class="text-sm leading-snug text-fg transition-colors group-hover:text-accent">
        {{ voice.name }}
      </h3>
      <p class="text-xs leading-relaxed text-fg-muted">{{ voice.about }}</p>
      <p class="mt-auto pt-1 text-xs text-fg-subtle">{{ counts }}</p>
    </div>
  </Link>
</template>
