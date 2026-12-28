<script setup lang="ts">
import { computed } from "vue";
import BarsScene from "./scenes/BarsScene.vue";
import ColumnsScene from "./scenes/ColumnsScene.vue";
import FilmScene from "./scenes/FilmScene.vue";
import FinaleScene from "./scenes/FinaleScene.vue";
import PersonScene from "./scenes/PersonScene.vue";
import WordsScene from "./scenes/WordsScene.vue";
import StoryGuess from "./StoryGuess.vue";
import YearInFilms from "./YearInFilms.vue";
import { reactionTo, type StorySlide } from "./story";
import { posterPicture } from "./story-pictures";

// `pick` is null until the viewer answers a guess slide; -1 means they skipped it.
const props = defineProps<{ slide: StorySlide; pick: number | null }>();
defineEmits<{ pick: [option: number] }>();

/** A title up to this long is set in the largest size. */
const SHORT_TITLE = 22;

const scene = computed(() => props.slide.scene);
const isShort = computed(() => props.slide.title.length <= SHORT_TITLE);
const caption = computed(() =>
  [reactionTo(props.slide.guess, props.pick), props.slide.caption].filter(Boolean).join(" "),
);
const filmHref = computed(() =>
  scene.value.kind === "film" ? `/media/${scene.value.film.slug}` : null,
);
</script>

<template>
  <StoryGuess
    v-if="slide.guess && pick === null"
    :guess="slide.guess"
    @pick="$emit('pick', $event)"
  />

  <div
    v-else
    class="slide"
    :class="[`on-${scene.kind}`, { mirrored: 'mirrored' in scene && scene.mirrored }]"
  >
    <FilmScene v-if="scene.kind === 'film'" :film="scene.film" />
    <PersonScene
      v-else-if="scene.kind === 'person'"
      :profile-path="scene.profilePath"
      :poster-path="scene.films[0]?.posterPath ?? null"
      :mirrored="scene.mirrored"
    />
    <YearInFilms
      v-else-if="scene.kind === 'year'"
      class="year-digits"
      :year="scene.year"
      :posters="scene.posters"
    />
    <p
      v-else-if="scene.kind === 'figure'"
      class="figure"
      :style="{ '--letters': scene.figure.length }"
    >
      {{ scene.figure }}
    </p>

    <div class="words">
      <h2 class="title" :class="{ short: isShort }">{{ slide.title }}</h2>
      <p v-if="caption" class="caption">{{ caption }}</p>
      <p v-if="filmHref" class="links">
        <a :href="filmHref" class="link">see the title</a>
        <a
          v-if="slide.soundtrackHref"
          :href="slide.soundtrackHref"
          target="_blank"
          rel="noopener"
          class="link"
        >
          find the soundtrack
        </a>
      </p>
      <div v-if="scene.kind === 'person'" class="films" aria-hidden="true">
        <template v-for="film in scene.films" :key="film.mediaId">
          <img
            v-if="film.posterPath"
            :src="posterPicture(film.posterPath)"
            alt=""
            class="film-poster"
          />
        </template>
      </div>
    </div>

    <ColumnsScene v-if="scene.kind === 'columns'" :columns="scene.columns" />
    <WordsScene v-else-if="scene.kind === 'words'" :words="scene.words" />
    <BarsScene
      v-else-if="scene.kind === 'bars'"
      :buckets="scene.buckets"
      :peak="scene.peak"
      :unit="scene.unit"
    />
    <FinaleScene v-else-if="scene.kind === 'finale'" :posters="scene.posters" />
  </div>
</template>

<style scoped>
/* The container's units measure the space inside the padding, which every scene fits itself to. */
.slide {
  position: absolute;
  z-index: 0;
  inset: 0;
  display: grid;
  container-type: size;
  grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
  gap: 2rem;
  padding: var(--story-inset);
}

.on-film,
.on-person,
.on-year,
.on-figure {
  align-content: end;
  grid-template-rows: auto;
}

.words {
  display: flex;
  min-inline-size: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
}

.title {
  max-inline-size: 24ch;
  font-size: clamp(1.75rem, min(6cqi, 11cqb), 4.5rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.05;
  overflow-wrap: anywhere;
  text-wrap: balance;
}

.title.short {
  max-inline-size: 14ch;
  font-size: clamp(2.5rem, min(10cqi, 17cqb), 8rem);
  line-height: 0.95;
}

.caption {
  max-inline-size: 44ch;
  font-size: clamp(1rem, 2.4cqi, 1.375rem);
  line-height: 1.45;
  text-wrap: pretty;
}

.links {
  display: flex;
  flex-wrap: wrap;
  column-gap: 1.5rem;
}

.link {
  padding-block: 0.75rem;
  font-size: 0.875rem;
  pointer-events: auto;
  text-decoration: underline;
  text-underline-offset: 0.3em;
}

/* Four digits of 0.6em: two by two on an upright screen, in one row on a wide one. */
.year-digits {
  inline-size: 1.25em;
  flex-wrap: wrap;
  font-size: min(calc(100cqi / 1.25), 38cqb);
  row-gap: 0.04em;
}

.figure {
  color: var(--accent);
  font-size: min(calc(100cqi / (var(--letters) * 0.6)), 88cqb);
  font-weight: 800;
  letter-spacing: -0.05em;
  line-height: 0.8;
}

.on-words .title.short,
.on-year .title.short,
.on-figure .title.short {
  max-inline-size: none;
  font-size: clamp(1.75rem, min(6cqi, 11cqb), 4.5rem);
}

.films {
  display: flex;
  gap: 0.75rem;
}

.film-poster {
  inline-size: clamp(3.5rem, 9cqi, 8rem);
  aspect-ratio: 2 / 3;
  border-radius: 0.375rem;
  object-fit: cover;
}

@media (orientation: portrait) {
  .title.short {
    font-size: clamp(2.5rem, 14cqi, 8rem);
  }
}

@media (orientation: landscape) {
  .year-digits {
    inline-size: auto;
    flex-wrap: nowrap;
    font-size: min(calc(100cqi / 2.45), 66cqb);
  }

  .on-person .words {
    max-inline-size: 44cqi;
  }

  .on-person.mirrored .words {
    justify-self: end;
    inline-size: 44cqi;
  }
}

/* A phone on its side has no height to stack in, so the scene stands beside the words. */
@media (orientation: landscape) and (height < 32rem) {
  .slide {
    --beside: 36vw;
  }

  .on-columns,
  .on-words,
  .on-bars {
    grid-template: minmax(0, 1fr) / var(--beside) minmax(0, 1fr);
  }

  .on-figure {
    align-items: end;
    grid-template-columns: auto minmax(0, 1fr);
  }

  .films {
    display: none;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .words > * {
    animation: rise 0.5s var(--ease-out) backwards;
  }

  .words > :nth-child(2) {
    animation-delay: 70ms;
  }

  .words > :nth-child(n + 3) {
    animation-delay: 140ms;
  }

  .year-digits,
  .figure {
    animation: settle 0.7s var(--ease-out) backwards;
    transform-origin: 0 100%;
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(1rem);
  }
}

@keyframes settle {
  from {
    opacity: 0;
    transform: scale(0.94);
  }
}
</style>
