<script setup lang="ts">
import { computed } from "vue";
import type { StoryRank } from "../story";
import { podiumPicture } from "../story-pictures";

/** The best films of the year, told from the last place to the first. */
const props = defineProps<{ ranks: StoryRank[] }>();

const places = computed(() =>
  props.ranks.map(({ film, score }, index) => ({
    title: film.title,
    score,
    place: index + 1,
    /** The last place is told first. */
    turn: props.ranks.length - 1 - index,
    poster: film.posterPath && podiumPicture(film.posterPath),
  })),
);
</script>

<template>
  <div class="podium-scene">
    <div class="fan" aria-hidden="true">
      <div
        v-for="{ place, turn, title, poster } in places"
        :key="place"
        class="card"
        :class="`place-${place}`"
        :style="{ '--turn': turn }"
      >
        <img v-if="poster" :src="poster" alt="" class="poster" />
        <span v-else class="poster">{{ title }}</span>
      </div>
    </div>

    <ol class="places">
      <li
        v-for="{ place, turn, title, score } in places"
        :key="place"
        class="place"
        :style="{ '--turn': turn }"
      >
        <span class="rank">{{ place }}</span>
        <span class="title">{{ title }}</span>
        <span class="score">{{ score }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.podium-scene {
  --first-turn: 700ms;
  --turn-length: 1700ms;

  display: grid;
  container-type: size;
  grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
  gap: 1.5rem;
}

/* Every card lies in the middle. The one on top pushes the others out to the sides. */
.fan {
  display: grid;
  place-items: center;
}

.card {
  block-size: min(100cqb - 8.5rem, 100cqi);
  aspect-ratio: 2 / 3;
  grid-area: 1 / 1;
}

.place-1 {
  z-index: 2;
}

.place-2 {
  z-index: 1;
  transform: translateX(34%) rotate(8deg) scale(0.8);
}

.place-3 {
  transform: translateX(-34%) rotate(-8deg) scale(0.8);
}

.poster {
  display: grid;
  inline-size: 100%;
  block-size: 100%;
  padding: 1rem;
  border-radius: 0.75rem;
  background: var(--border);
  box-shadow: 0 1rem 3rem oklch(0 0 0 / 0.5);
  object-fit: cover;
  place-items: center;
}

img.poster {
  padding: 0;
}

.places {
  display: grid;
  align-content: end;
  gap: 0.5rem;
}

.place {
  display: grid;
  align-items: baseline;
  font-size: 1rem;
  gap: 1rem;
  grid-template-columns: 1ch minmax(0, 1fr) auto;
}

.place:first-child {
  font-size: 1.375rem;
  font-weight: 700;
}

.title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (orientation: landscape) {
  .podium-scene {
    align-items: center;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr);
    gap: 3rem;
  }

  .fan {
    block-size: 100%;
  }

  .card {
    block-size: min(100cqb - 1rem, 45cqi);
  }

  .places {
    align-content: center;
    gap: 1rem;
  }

  .place {
    font-size: 1.25rem;
  }

  .place:first-child {
    font-size: 2rem;
  }
}

/* A phone on its side: the list is narrow, so a long title takes a second line. */
@media (orientation: landscape) and (height < 32rem) {
  .podium-scene {
    gap: 1.5rem;
  }

  .place,
  .place:first-child {
    font-size: 1rem;
  }

  .title {
    white-space: normal;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .card {
    --arrives: calc(var(--first-turn) + var(--turn) * var(--turn-length));

    animation:
      arrive 0.7s var(--ease-out) var(--arrives) backwards,
      step-aside 0.6s var(--ease-out) calc(var(--arrives) + var(--turn-length)) backwards;
  }

  .place {
    animation: name-it 0.4s var(--ease-out)
      calc(var(--first-turn) + var(--turn) * var(--turn-length) + 350ms) backwards;
  }
}

@keyframes arrive {
  from {
    opacity: 0;
    scale: 0.7;
    translate: 0 30%;
  }
}

@keyframes step-aside {
  from {
    transform: none;
  }
}

@keyframes name-it {
  from {
    opacity: 0;
    transform: translateY(0.5rem);
  }
}
</style>
