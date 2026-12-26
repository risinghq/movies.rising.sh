<script setup lang="ts">
import { Link } from "@void/vue";
import type { ProfileActivityItem } from "@/domain/insights/profile";
import { dayText } from "@/shared/dates";

defineProps<{
  items: ProfileActivityItem[];
}>();

function activityIcon(item: ProfileActivityItem) {
  return item.mediaType === "show" ? "i-lucide:tv" : "i-lucide:film";
}

function activityVerb(item: ProfileActivityItem) {
  if (item.kind === "finished") return "finished";
  if (item.seasonNumber === null) return "watched";
  if (item.episodeNumber === null) return "watched an episode of";
  return `watched S${item.seasonNumber}·E${item.episodeNumber} of`;
}
</script>

<template>
  <ul class="panel font-mono">
    <li
      v-for="item in items"
      :key="item.id"
      class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-3"
    >
      <p class="flex min-w-0 items-baseline gap-3 text-sm leading-snug text-fg-subtle">
        <span
          class="size-4 shrink-0 self-start mt-0.5"
          :class="activityIcon(item)"
          aria-hidden="true"
        />
        <span class="min-w-0">
          {{ activityVerb(item) }}
          <Link
            :href="`/media/${item.slug}`"
            class="rounded text-fg transition-colors hover:text-accent focus-ring"
          >
            {{ item.title }}
          </Link>
        </span>
      </p>
      <time :datetime="item.watchedOn" class="pl-7 text-xs text-fg-subtle sm:pl-0">
        {{ dayText(item.watchedOn) }}
      </time>
    </li>
  </ul>
</template>
