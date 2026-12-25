<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { Props as VoicePage } from "../../../pages/voices/[slug]/index.server";
import { tmdbImage } from "@/shared/tmdb-image";
import { countText } from "@/shared/voices";

const props = defineProps<{ voiceSlug: string; post: VoicePage["posts"][number] }>();

const POSTERS = 8;

const details = computed(() => {
  const { titles, publishedOn } = props.post;
  const seen = titles.filter((title) => title.status === "completed").length;
  const count = countText(titles.length, "title");
  return [publishedOn, seen > 0 ? `${seen} of ${count} seen` : count].filter(Boolean).join(" · ");
});

const quotedFilms = computed(
  () => props.post.titles.filter((title) => title.quote !== null).length,
);
const posters = computed(() =>
  props.post.titles.flatMap((title) => title.posterPath ?? []).slice(0, POSTERS),
);
const filmNames = computed(() => props.post.titles.map((title) => title.title).join(", "));
</script>

<template>
  <article class="episode">
    <div class="flex min-w-0 flex-col gap-1.5">
      <h2 class="text-base font-medium leading-snug text-fg">
        <Link :href="`/voices/${voiceSlug}/${post.slug}`" class="link focus-ring">
          {{ post.title }}
        </Link>
      </h2>
      <p class="text-xs text-fg-subtle">{{ details }}</p>
      <p class="line-clamp-2 font-sans text-sm text-fg-muted">{{ filmNames }}</p>
      <p v-if="quotedFilms" class="mt-1 flex items-center gap-3 text-xs text-fg">
        <span class="flex -space-x-2" aria-hidden="true">
          <img
            v-for="host in post.hosts"
            :key="host.name"
            :src="host.face"
            alt=""
            width="28"
            height="28"
            loading="lazy"
            class="size-7 rounded-full ring-2 ring-bg"
          />
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="i-lucide:quote size-4 text-accent" aria-hidden="true" />
          quotes on {{ countText(quotedFilms, "title") }}
        </span>
      </p>
    </div>

    <div class="posters" aria-hidden="true">
      <img
        v-for="path in posters"
        :key="path"
        :src="tmdbImage(path, 'w92')"
        alt=""
        loading="lazy"
        decoding="async"
        class="aspect-2/3 w-full rounded-sm object-cover"
      />
    </div>
  </article>
</template>

<style scoped>
.episode {
  position: relative;
  display: grid;
  gap: 1rem;
  padding-block: 1.25rem;
}

/* The whole row opens the episode. */
.link::after {
  position: absolute;
  inset: 0;
  content: "";
}

.link {
  border-radius: 0.25rem;
  transition: color 150ms ease-out;
}

@media (hover: hover) and (pointer: fine) {
  .episode:hover .link {
    color: var(--accent);
  }
}

.posters {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 3.25rem));
  gap: 0.375rem;
}

@media (width >= 48rem) {
  .episode {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 2.5rem;
  }

  .posters {
    grid-template-columns: repeat(8, 3.25rem);
  }
}
</style>
