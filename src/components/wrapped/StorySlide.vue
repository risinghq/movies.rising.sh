<script setup lang="ts">
import { computed } from "vue";
import BarsScene from "./scenes/BarsScene.vue";
import ColumnsScene from "./scenes/ColumnsScene.vue";
import FilmScene from "./scenes/FilmScene.vue";
import FigureScene from "./scenes/FigureScene.vue";
import PersonScene from "./scenes/PersonScene.vue";
import PodiumScene from "./scenes/PodiumScene.vue";
import PostersScene from "./scenes/PostersScene.vue";
import PosterWall from "./scenes/PosterWall.vue";
import RecapScene from "./scenes/RecapScene.vue";
import WordsScene from "./scenes/WordsScene.vue";
import StoryGuess from "./StoryGuess.vue";
import YearInFilms from "./YearInFilms.vue";
import { beatsOf, reactionTo, type StorySlide } from "./story";
import { posterPicture } from "./story-pictures";

// `pick` is null until the viewer answers a guess slide; -1 means they skipped it.
const props = defineProps<{ slide: StorySlide; pick: number | null }>();
defineEmits<{ pick: [option: number] }>();

/** A title up to this long is set in the largest size. */
const SHORT_TITLE = 22;

/** A word up to this long fits a phone in the largest size, so its hyphen need not break. */
const WHOLE_WORD = 10;
const WORD_JOINER = "\u2060";

function keepWhole(word: string): string {
  return word.length <= WHOLE_WORD ? word.replaceAll("-", `-${WORD_JOINER}`) : word;
}

const scene = computed(() => props.slide.scene);
const title = computed(() => props.slide.title.split(" ").map(keepWhole).join(" "));
const isShort = computed(() => props.slide.title.length <= SHORT_TITLE);
const lead = computed(() => reactionTo(props.slide.guess, props.pick) ?? props.slide.lead);
const beats = computed(() => beatsOf(props.slide));
const beatStyle = computed(() => ({
  "--reveal": `${beats.value.reveal}ms`,
  "--detail": `${beats.value.detail}ms`,
}));
const stops = computed(() => (scene.value.kind === "figure" ? scene.value.stops : []));
const stopStyle = computed(() => {
  const leg = (beats.value.detail - beats.value.reveal) / (stops.value.length + 1);
  return { "--leg": `${leg}ms` };
});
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
    :style="beatStyle"
  >
    <FilmScene v-if="scene.kind === 'film'" :film="scene.film" />
    <PersonScene
      v-else-if="scene.kind === 'person'"
      :profile-path="scene.profilePath"
      :poster-path="scene.films[0]?.posterPath ?? null"
      :mirrored="scene.mirrored"
    />
    <YearInFilms
      v-else-if="scene.kind === 'cover'"
      class="year-digits"
      :year="scene.year"
      :posters="scene.posters"
    />
    <PosterWall v-else-if="scene.kind === 'podium'" :posters="scene.wall" />

    <div class="words">
      <p v-if="lead" class="lead">{{ lead }}</p>
      <FigureScene
        v-if="scene.kind === 'figure'"
        :figure="scene.figure"
        :stops="scene.stops"
        :delay="beats.reveal"
        :duration="beats.detail - beats.reveal"
      />
      <h2 class="title" :class="{ short: isShort }">{{ title }}</h2>
      <div v-if="slide.caption || stops.length" class="caption" :style="stopStyle">
        <span
          v-for="({ cheer }, index) in stops"
          :key="cheer"
          class="cheer"
          :style="{ '--i': index }"
          aria-hidden="true"
          >{{ cheer }}</span
        >
        <p class="detail">{{ slide.caption }}</p>
      </div>
      <div v-if="scene.kind === 'person'" class="films detail">
        <template v-for="film in scene.films" :key="film.mediaId">
          <img
            v-if="film.posterPath"
            :src="posterPicture(film.posterPath)"
            :alt="film.title"
            class="film-poster"
          />
        </template>
      </div>
      <a v-if="filmHref" :href="filmHref" class="link detail">see the title</a>
    </div>

    <ColumnsScene v-if="scene.kind === 'columns'" :columns="scene.columns" />
    <WordsScene v-else-if="scene.kind === 'words'" :words="scene.words" />
    <BarsScene v-else-if="scene.kind === 'bars'" :buckets="scene.buckets" :unit="scene.unit" />
    <PodiumScene v-else-if="scene.kind === 'podium'" :ranks="scene.ranks" />
    <PostersScene v-else-if="scene.kind === 'posters'" :posters="scene.posters" />
    <RecapScene
      v-else-if="scene.kind === 'recap'"
      :year="scene.year"
      :posters="scene.posters"
      :rows="scene.rows"
    />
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
.on-cover,
.on-figure,
.on-words {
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

.lead {
  font-size: clamp(1.125rem, 3cqi, 1.75rem);
  line-height: 1.35;
  text-wrap: balance;
}

/* The cheers of a count pass where the detail will stand. */
.caption {
  display: grid;
  max-inline-size: 44ch;
  font-size: clamp(1rem, 2.4cqi, 1.375rem);
  line-height: 1.45;
  text-wrap: pretty;
}

.caption > * {
  grid-area: 1 / 1;
}

.cheer {
  font-weight: 700;
  opacity: 0;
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

.on-words .title.short,
.on-podium .title.short,
.on-recap .title.short,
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

  /* The ranking needs the height more than its title does. */
  .on-columns .title.short {
    font-size: clamp(1.75rem, min(14cqi, 7cqb), 8rem);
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
  .on-podium,
  .on-posters,
  .on-bars {
    grid-template: minmax(0, 1fr) / var(--beside) minmax(0, 1fr);
  }

  /* The two halves of the recap already stand side by side, with room over the year. */
  .on-recap {
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  }

  .on-recap > * {
    grid-area: 1 / 1;
  }

  .films {
    display: none;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .lead,
  .title,
  .detail {
    animation: rise 0.6s var(--ease-out) backwards;
  }

  .title {
    animation-delay: var(--reveal);
  }

  .detail {
    animation-delay: var(--detail);
  }

  .cheer {
    animation: pass var(--leg) linear calc(var(--reveal) + (var(--i) + 1) * var(--leg));
  }

  .year-digits {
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

@keyframes pass {
  15%,
  85% {
    opacity: 1;
    transform: none;
  }

  from {
    opacity: 0;
    transform: translateY(0.5rem);
  }
}

@keyframes settle {
  from {
    opacity: 0;
    transform: scale(0.94);
  }
}
</style>
