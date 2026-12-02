<script setup lang="ts">
import { computed, ref } from "vue";
import type { Props } from "./[slug].server";
import { genderLabel } from "@/domain/catalog/people";
import {
  filterFilmography,
  genreTally,
  signatureGenres,
  type FilmographyFilter,
} from "@/domain/catalog/filmography";
import { useUrlState } from "@/composables/useUrlState";
import FavoriteButton from "@/components/FavoriteButton.vue";
import FilmographySection from "@/components/person/FilmographySection.vue";
import PersonBio from "@/components/person/PersonBio.vue";
import { tmdbImage } from "@/shared/tmdb-image";

const props = defineProps<Props>();

function yearsBetween(from: string, to: Date): number | null {
  const start = new Date(from);
  let years = to.getFullYear() - start.getFullYear();
  const monthDiff = to.getMonth() - start.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && to.getDate() < start.getDate())) years -= 1;
  return years >= 0 ? years : null;
}

const lifespan = computed(() => {
  const { birthday, deathday } = props.person;
  if (!birthday) return deathday ? `died ${deathday}` : null;
  const age = yearsBetween(birthday, deathday ? new Date(deathday) : new Date());
  if (deathday) return `${birthday} to ${deathday}${age === null ? "" : ` (aged ${age})`}`;
  return `born ${birthday}${age === null ? "" : ` (age ${age})`}`;
});

const meta = computed(() =>
  [genderLabel(props.person.gender)?.toLowerCase(), lifespan.value, props.person.placeOfBirth]
    .filter(Boolean)
    .join(" · "),
);

const signature = computed(() => signatureGenres(props.sections));
const knownFor = computed(() =>
  [
    props.person.knownForDepartment?.toLowerCase(),
    signature.value.length ? `mostly ${signature.value.join(", ")}` : null,
  ]
    .filter(Boolean)
    .join(" · "),
);

const seen = ref<string>("all");
const type = ref<string>("all");
const genre = ref<string>("");
useUrlState({ seen, type, genre }, { seen: "all", type: "all", genre: "" });

const filter = computed<FilmographyFilter>(() => ({
  seen: seen.value === "seen" ? "seen" : "all",
  type: type.value === "movie" || type.value === "show" ? type.value : "all",
  genre: genre.value,
}));
const filtered = computed(
  () => filter.value.seen !== "all" || filter.value.type !== "all" || filter.value.genre !== "",
);

const allItems = computed(() => props.sections.flatMap((s) => s.items));
const seenCount = computed(
  () => new Set(allItems.value.filter((i) => i.seen).map((i) => i.slug)).size,
);
const hasBothTypes = computed(
  () =>
    allItems.value.some((i) => i.mediaType === "movie") &&
    allItems.value.some((i) => i.mediaType === "show"),
);
const genres = computed(() => genreTally(props.sections));

const shownSections = computed(() => filterFilmography(props.sections, filter.value));
// Two-row previews only help when several departments compete for the page.
const clamped = computed(() => !filtered.value && shownSections.value.length > 1);

function clearFilters() {
  seen.value = "all";
  type.value = "all";
  genre.value = "";
}

const chip =
  "shrink-0 px-2.5 py-1 rounded-md text-xs font-mono transition-colors focus-ring whitespace-nowrap";
function chipClass(active: boolean) {
  return active ? "bg-bg-muted text-fg" : "text-fg-muted hover:text-fg";
}
</script>

<template>
  <main class="flex-1">
    <header
      class="container grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3.5 gap-y-3 pt-4 pb-2 sm:(grid-cols-[6.5rem_minmax(0,1fr)] gap-x-6 gap-y-2 pt-7 pb-4) motion-safe:animate-slide-up animate-fill-both"
    >
      <div
        class="poster-wrap self-start sm:row-span-2 rounded-md overflow-hidden border border-border bg-bg-elevated"
      >
        <img
          v-if="person.profilePath"
          :src="tmdbImage(person.profilePath, 'w185')"
          :alt="person.name"
          loading="eager"
        />
        <div v-else class="w-full h-full flex items-center justify-center text-fg-subtle">
          <span class="i-lucide:user w-6 h-6" aria-hidden="true" />
        </div>
      </div>

      <div class="flex items-start justify-between gap-3 min-w-0">
        <div class="flex flex-col gap-1.5 sm:gap-2 min-w-0">
          <h1
            class="font-mono text-[1.375rem] sm:text-[2rem] font-semibold leading-[1.15] sm:leading-[1.1] sm:tracking-[-0.01em] break-words"
          >
            {{ person.name }}
          </h1>
          <p v-if="meta" class="font-mono text-xs sm:text-[0.8125rem] text-fg-muted">
            {{ meta }}
          </p>
          <p v-if="knownFor" class="font-mono text-xs sm:text-[0.8125rem] text-fg-subtle">
            {{ knownFor }}
          </p>
        </div>
        <FavoriteButton
          class="shrink-0 max-sm:(-mt-1.5 -mr-1.5 border-transparent)"
          :target="{ type: 'person', personId: person.id }"
          :initial="isFavorited"
          :logged-in="!!user"
        />
      </div>

      <PersonBio
        v-if="person.biography"
        class="col-span-2 sm:(col-span-1 col-start-2)"
        :text="person.biography"
      />
    </header>

    <div class="container flex flex-col gap-8 pt-4 pb-10 sm:pb-16">
      <div class="flex flex-col gap-2" role="group" aria-label="filter credits">
        <div v-if="seenCount || hasBothTypes" class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div v-if="seenCount" class="flex items-center gap-1">
            <button
              v-for="option in ['all', 'seen']"
              :key="option"
              type="button"
              :class="[chip, chipClass(seen === option)]"
              :aria-pressed="seen === option"
              @click="seen = option"
            >
              {{ option === "seen" ? `seen · ${seenCount}` : "all" }}
            </button>
          </div>
          <div v-if="hasBothTypes" class="flex items-center gap-1">
            <button
              v-for="option in ['all', 'movie', 'show']"
              :key="option"
              type="button"
              :class="[chip, chipClass(type === option)]"
              :aria-pressed="type === option"
              @click="type = option"
            >
              {{ option === "all" ? "movies + shows" : `${option}s` }}
            </button>
          </div>
        </div>
        <div
          v-if="genres.length > 1"
          class="flex gap-1 overflow-x-auto sm:flex-wrap -mx-4 px-4 sm:(mx-0 px-0) chip-row"
        >
          <button
            v-for="g in genres"
            :key="g.genre"
            type="button"
            :class="[chip, chipClass(genre === g.genre)]"
            :aria-pressed="genre === g.genre"
            @click="genre = genre === g.genre ? '' : g.genre"
          >
            {{ g.genre }} <span class="text-fg-subtle">{{ g.count }}</span>
          </button>
        </div>
      </div>

      <FilmographySection
        v-for="section in shownSections"
        :key="`${seen}-${type}-${genre}-${section.department}`"
        v-bind="section"
        :clamped="clamped"
      />

      <p v-if="filtered && !shownSections.length" class="font-mono text-sm text-fg-muted">
        nothing matches these filters.
        <button type="button" class="text-accent hover:underline" @click="clearFilters">
          clear
        </button>
      </p>
    </div>
  </main>
</template>

<style scoped>
.chip-row {
  scrollbar-width: none;
}

.chip-row::-webkit-scrollbar {
  display: none;
}
</style>
