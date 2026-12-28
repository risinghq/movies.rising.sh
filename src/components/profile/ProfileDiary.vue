<script setup lang="ts">
import type { DiaryEntry, DiaryMonth } from "@/domain/insights/diary";
import PosterCard from "@/components/media/PosterCard.vue";
import { countText } from "@/shared/voices";

/** What was watched, as posters under the name of their month. */
defineProps<{ months: readonly DiaryMonth[] }>();

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function monthName(month: string) {
  return monthFormat.format(new Date(`${month}-01`)).toLowerCase();
}

function factOf({ finished, lastDay, mediaType, watchCount }: DiaryEntry) {
  const day = dayFormat.format(new Date(lastDay)).toLowerCase();
  if (mediaType === "movie") return watchCount > 1 ? `${day}, ${watchCount} times` : day;
  if (watchCount === 0) return `finished ${day}`;

  const episodes = countText(watchCount, "episode");
  return finished ? `${episodes}, finished` : episodes;
}
</script>

<template>
  <ol class="diary">
    <li v-for="{ month, entries } in months" :key="month" class="month">
      <h3 class="name">{{ monthName(month) }} <span class="year">{{ month.slice(0, 4) }}</span></h3>
      <ul class="titles">
        <li v-for="entry in entries" :key="entry.mediaId">
          <PosterCard
            :title="entry.title"
            :subtitle="factOf(entry)"
            :slug="entry.slug"
            :poster-path="entry.posterPath"
          />
        </li>
      </ul>
    </li>
  </ol>
</template>

<style scoped>
.diary {
  display: grid;
  gap: 2rem;
}

.month {
  display: grid;
  gap: 0.75rem;
}

.name {
  font-family: var(--font-mono, monospace);
  font-size: 0.9375rem;
  font-weight: 500;
}

.year {
  color: var(--fg-subtle);
  font-weight: 400;
}

.titles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.25rem 0.75rem;
}

@media (width >= 40rem) {
  .titles {
    grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
    gap: 1.5rem 1rem;
  }
}

@media (width >= 64rem) {
  .month {
    grid-template-columns: 9rem minmax(0, 1fr);
    gap: 1rem;
  }

  .name {
    position: sticky;
    inset-block-start: 5rem;
    align-self: start;
  }

  .year {
    display: block;
  }
}
</style>
