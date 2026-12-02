<script setup lang="ts">
import { genreTally } from "@/domain/catalog/filmography";

// Each row shows only when it can narrow the list: "seen" once the viewer has
// seen something, the type toggle when both movies and shows appear, and genre
// chips when there is more than one genre.
defineProps<{
  seenCount: number;
  hasBothTypes: boolean;
  genres: ReturnType<typeof genreTally>;
}>();

const seen = defineModel<string>("seen", { required: true });
const type = defineModel<string>("type", { required: true });
const genre = defineModel<string>("genre", { required: true });

const chip =
  "shrink-0 px-2.5 py-1 rounded-md text-xs font-mono transition-colors focus-ring whitespace-nowrap";
function chipClass(active: boolean) {
  return [chip, active ? "bg-bg-muted text-fg" : "text-fg-muted hover:text-fg"];
}

const typeLabel = (option: string) => (option === "all" ? "movies + shows" : `${option}s`);
const seenLabel = (option: string, count: number) =>
  option === "seen" ? `seen · ${count}` : "all";
const toggleGenre = (value: string) => {
  genre.value = genre.value === value ? "" : value;
};
</script>

<template>
  <div class="flex flex-col gap-2" role="group" aria-label="filter credits">
    <div v-if="seenCount || hasBothTypes" class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div v-if="seenCount" class="flex items-center gap-1">
        <button
          v-for="option in ['all', 'seen']"
          :key="option"
          type="button"
          :class="chipClass(seen === option)"
          :aria-pressed="seen === option"
          @click="seen = option"
        >
          {{ seenLabel(option, seenCount) }}
        </button>
      </div>
      <div v-if="hasBothTypes" class="flex items-center gap-1">
        <button
          v-for="option in ['all', 'movie', 'show']"
          :key="option"
          type="button"
          :class="chipClass(type === option)"
          :aria-pressed="type === option"
          @click="type = option"
        >
          {{ typeLabel(option) }}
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
        :class="chipClass(genre === g.genre)"
        :aria-pressed="genre === g.genre"
        @click="toggleGenre(g.genre)"
      >
        {{ g.genre }} <span class="text-fg-subtle">{{ g.count }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.chip-row {
  scrollbar-width: none;
}

.chip-row::-webkit-scrollbar {
  display: none;
}
</style>
