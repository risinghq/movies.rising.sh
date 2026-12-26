<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { WrappedPersonStat } from "@/domain/insights/wrapped";
import { tmdbImage } from "@/shared/tmdb-image";
import { countText } from "@/shared/voices";
import { formatMetric } from "./format";

const props = defineProps<{
  actors: WrappedPersonStat[];
  directors: WrappedPersonStat[];
  crew: WrappedPersonStat[];
}>();

const sections = computed(() => [
  { label: "actors", copy: "the faces you kept running into", items: props.actors },
  { label: "directors + creators", copy: "the voices steering your year", items: props.directors },
  { label: "crew", copy: "the names behind the scenes", items: props.crew },
]);

function personFacts(person: WrappedPersonStat) {
  return [person.subtitle, countText(person.titleCount, "title")].filter(Boolean).join(" · ");
}
</script>

<template>
  <div class="grid gap-8 font-mono xl:grid-cols-3">
    <section v-for="section in sections" :key="section.label" class="flex min-w-0 flex-col gap-4">
      <div class="flex flex-col gap-1">
        <h3 class="text-sm text-fg">{{ section.label }}</h3>
        <p class="text-xs text-fg-subtle">{{ section.copy }}</p>
      </div>

      <ol v-if="section.items.length > 0" class="panel">
        <li v-for="(person, index) in section.items" :key="person.personId">
          <Link
            :href="`/person/${person.slug}`"
            class="group grid grid-cols-[1rem_2.75rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 focus-ring focus-visible:ring-inset"
          >
            <span class="text-xs text-fg-subtle tabular-nums">{{ index + 1 }}</span>
            <span
              class="grid size-11 place-items-center overflow-hidden rounded-full bg-bg-elevated text-fg-subtle"
            >
              <img
                v-if="person.profilePath"
                :src="tmdbImage(person.profilePath, 'w185')"
                alt=""
                loading="lazy"
                decoding="async"
                class="size-full object-cover"
              />
              <span v-else class="i-lucide:user size-4" aria-hidden="true" />
            </span>
            <span class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate text-sm text-fg transition-colors group-hover:text-accent">
                {{ person.name }}
              </span>
              <span class="truncate text-xs text-fg-subtle">{{ personFacts(person) }}</span>
            </span>
            <span class="text-right text-xs text-fg-subtle">
              {{ formatMetric(person.minutes, person.watchCount) }}
            </span>
          </Link>
        </li>
      </ol>
      <p v-else class="panel-empty">nobody here yet.</p>
    </section>
  </div>
</template>
