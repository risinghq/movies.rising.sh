<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import type { Opinion } from "@/read-models/opinions";
import { isHeard } from "@/shared/spoken-words";
import FilmStill from "@/components/media/FilmStill.vue";
import OpinionScene from "@/components/voices/OpinionScene.vue";
import ReelStrip from "@/components/voices/ReelStrip.vue";

/** Films on one screen, one at a time, with what was said about each as its subtitles. */
const props = defineProps<{
  opinions: readonly Opinion[];
  /** On the page of the voice itself, which need not name it again. */
  oneVoice?: boolean;
}>();

const index = ref(0);
const opinion = computed(() => props.opinions[index.value]);
/** Every still shown so far, so one fades into another and none loads before it is asked for. */
const shown = ref([0]);

const scene = ref<InstanceType<typeof OpinionScene> | null>(null);

const nextHeard = computed(() =>
  props.opinions.findIndex(
    ({ quotes }, position) => position > index.value && quotes.some(isHeard),
  ),
);
const nextFilm = computed(() => props.opinions[nextHeard.value]?.film.title);

function show(position: number) {
  index.value = position;
  if (!shown.value.includes(position)) shown.value = [...shown.value, position];
}

async function playNext() {
  show(nextHeard.value);
  await nextTick();
  scene.value?.play();
}
</script>

<template>
  <div class="reel" data-ground="dark">
    <div class="screen" aria-hidden="true">
      <FilmStill
        v-for="position in shown"
        :key="position"
        :film="opinions[position].film"
        sizes="100vw"
        loading="eager"
        class="picture"
        :class="{ away: position !== index }"
      />
    </div>

    <OpinionScene
      :key="opinion.id"
      ref="scene"
      class="scene"
      :opinion="opinion"
      :next-film="nextFilm"
      :one-voice="oneVoice"
      @next="playNext"
    />

    <ReelStrip
      v-if="opinions.length > 1"
      class="strip"
      :films="opinions.map(({ film }) => film)"
      :current="index"
      @choose="show"
    />
  </div>
</template>

<style scoped>
/* The page sets the --reel values, and is the container that --edge measures. */
.reel {
  --edge: max(clamp(1rem, 3cqi, 1.5rem), calc((100cqi - 72rem) / 2 + 1.5rem));

  position: relative;
  isolation: isolate;
  display: grid;
  grid-area: var(--reel-area, auto);
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: var(--reel-rows, minmax(0, 1fr) auto);
  row-gap: 2rem;
  min-block-size: var(--reel-height, 34rem);
  overflow: hidden;
  background: var(--bg);
  color: var(--fg);
}

.screen {
  position: absolute;
  z-index: -1;
  inset: 0;
}

/* Dark where the words are, and clear where the film is. */
.screen::after {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to top, var(--bg) 4%, oklch(from var(--bg) l c h / 0.82) 34%, transparent 82%),
    linear-gradient(to right, oklch(from var(--bg) l c h / 0.7), transparent 70%);
  content: "";
}

.picture {
  position: absolute;
  inset: 0;
  transition: opacity 400ms ease-out;
}

.away {
  opacity: 0;
}

/* Both count from the last row, since a page may have a row of its own above. */
.scene {
  grid-row: -3;
  align-self: end;
  padding: var(--scene-start, 8rem) var(--edge) 0;
}

.strip {
  grid-row: -2;
  padding: 0 var(--edge) 1.5rem;
}

@media (prefers-reduced-motion: no-preference) {
  .picture:not(:first-child) {
    animation: arrive 400ms ease-out;
  }
}

@keyframes arrive {
  from {
    opacity: 0;
  }
}
</style>
