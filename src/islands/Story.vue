<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import type { WrappedSummary } from "@/domain/insights/wrapped";
import StoryBackdrop from "@/components/wrapped/StoryBackdrop.vue";
import StorySlide from "@/components/wrapped/StorySlide.vue";
import StoryFooter, { type StoryMode } from "@/components/wrapped/StoryFooter.vue";
import { beatsOf, buildStory } from "@/components/wrapped/story";
import { preloadPictures } from "@/components/wrapped/story-pictures";
import { firstSoundtrack, type SoundtrackClip } from "@/components/wrapped/story-music";
import { leaveByLink, leaveStory, whenOpenedElsewhere } from "@/components/wrapped/story-exit";
import { createSwipe, type SwipeStep } from "@/components/wrapped/story-swipe";
import {
  playFinishSound,
  rememberSound,
  setMusic,
  soundWasEnabled,
  startAmbient,
  stopAmbient,
} from "@/components/wrapped/story-sound";

// `shareUrl` is null for a profile that is not public: its link would show a lock.
const props = defineProps<{
  wrapped: WrappedSummary;
  displayName: string;
  overviewHref: string;
  shareUrl: string | null;
  shareFooter: string;
}>();

const LEAVE_MS = 140;

const slides = computed(() => buildStory(props.wrapped, props.displayName));
const index = ref(0);
const last = computed(() => slides.value.length - 1);
const slide = computed(() => slides.value[index.value]);

// The slide on stage. It fades before the next one takes its place.
const shown = ref(slide.value);
const stage = useTemplateRef<HTMLElement>("stage");
const isStill = ref(false);

async function leaveStage() {
  if (isStill.value) return;
  await stage.value?.animate({ opacity: 0 }, { duration: LEAVE_MS, fill: "forwards" }).finished;
}

// The backdrop of the slide before stays until the next one has opened over it.
const backdrops = ref(slide.value ? [slide.value] : []);

function showBackdrop() {
  const [before, next] = [shown.value, slide.value];
  if (!before || !next || before === next) return;
  backdrops.value = isStill.value ? [next] : [before, next];
}

function dropCovered() {
  backdrops.value = backdrops.value.slice(-1);
}

function preloadNext() {
  const next = slides.value[index.value + 1];
  if (next) preloadPictures(next);
}

watch(slide, async () => {
  preloadNext();
  await leaveStage();
  showBackdrop();
  shown.value = slide.value;

  await nextTick();
  if (!isTelling.value) showAll();
});

const sound = ref(false);

function toggleSound() {
  sound.value = !sound.value;
  rememberSound(sound.value);
  if (sound.value) startAmbient();
  else stopAmbient();
}

// A guess slide shows its question first. A pick of -1 means the viewer skipped the guess.
const picks = ref<Record<string, number>>({});
const asks = computed(
  () => Boolean(slide.value?.guess) && picks.value[slide.value!.id] === undefined,
);

// A slide tells itself in beats, once. The step at the top fills meanwhile, and its animation is
// the clock. Then the slide waits for the viewer.
const told = ref<Record<string, true>>({});
const isTelling = computed(() => {
  const current = slide.value;
  if (!current || asks.value || isStill.value) return false;
  return beatsOf(current).end > 0 && !told.value[current.id];
});

function showAll() {
  const running = stage.value?.getAnimations({ subtree: true }) ?? [];
  for (const animation of running) {
    const neverEnds = animation.effect?.getComputedTiming().endTime === Infinity;
    if (!neverEnds) animation.finish();
  }
}

function endTelling() {
  if (slide.value) told.value = { ...told.value, [slide.value.id]: true };
}

const mode = computed<StoryMode>(() => {
  if (index.value === 0) return "cover";
  if (asks.value) return "asks";
  return isTelling.value ? "telling" : "told";
});

const pick = computed(() => picks.value[shown.value?.id ?? ""] ?? null);

function choose(option: number) {
  if (asks.value && slide.value) picks.value = { ...picks.value, [slide.value.id]: option };
}

const nowPlaying = ref<SoundtrackClip | null>(null);

// The question must not give itself away, so its music waits for the answer.
watch([slide, sound, asks], async ([current, on, isAsking]) => {
  nowPlaying.value = null;
  const titles = on && !isAsking ? current?.music : undefined;
  if (!titles?.length) return setMusic(null);

  const clip = await firstSoundtrack(titles);
  if (slide.value !== current || !sound.value) return;
  nowPlaying.value = clip;
  setMusic(clip?.src ?? null);
});

function goOn() {
  if (asks.value) return choose(-1);
  if (!isTelling.value) return go(index.value + 1);
  endTelling();
  showAll();
}

function start(withSound: boolean) {
  if (withSound !== sound.value) toggleSound();
  go(1);
}

function go(next: number) {
  const target = Math.min(Math.max(next, 0), last.value);
  if (sound.value) {
    startAmbient();
    if (target !== index.value && target === last.value) playFinishSound();
  }

  index.value = target;
  history.replaceState(null, "", `#${slides.value[index.value]?.id ?? ""}`);
}

// A swipe asks for the next slide, so it does not stop to finish this one. A question still
// answers first.
function step(by: SwipeStep) {
  if (by === 1 && asks.value) return choose(-1);
  go(index.value + by);
}

const swipe = createSwipe({
  stage: () => stage.value,
  leaves: (by) => !(by === 1 && asks.value) && Boolean(slides.value[index.value + by]),
  onStep: step,
});

const KEYS: Record<string, () => void> = {
  ArrowRight: goOn,
  ArrowLeft: () => go(index.value - 1),
  " ": goOn,
  Escape: () => leaveStory(props.overviewHref),
};

function onKey(event: KeyboardEvent) {
  const pressesControl = event.key === " " && (event.target as Element).closest?.("a, button");
  const act = KEYS[event.key];
  if (!act || pressesControl || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  act();
}

// The year page is opened ahead when Back cannot show it.
const opensYearAhead = ref(false);

onMounted(() => {
  whenOpenedElsewhere(props.overviewHref, () => (opensYearAhead.value = true));
  isStill.value = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const start = slides.value.findIndex((item) => `#${item.id}` === location.hash);
  if (start > 0) index.value = start;
  else preloadNext();

  sound.value = soundWasEnabled();
  window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKey);
  setMusic(null);
  stopAmbient();
});
</script>

<template>
  <section
    v-if="slide && shown"
    class="story"
    :class="shown.ground"
    data-ground="dark"
    data-story
    aria-roledescription="story"
    aria-label="your year as a story"
    @pointerdown="swipe.down"
    @pointermove="swipe.move"
    @pointerup="swipe.up"
    @pointercancel="swipe.cancel"
  >
    <StoryBackdrop
      v-for="(item, position) in backdrops"
      :key="item.id"
      :slide="item"
      :class="[item.ground, { opens: position > 0 }]"
      @animationend.self="dropCovered"
    />
    <div class="tap back" @click="go(index - 1)" />
    <div class="tap forward" @click="goOn" />

    <div :key="shown.id" ref="stage" class="stage" aria-live="polite">
      <StorySlide :slide="shown" :pick="pick" @pick="choose" />
    </div>

    <header class="top">
      <ol class="progress" aria-hidden="true">
        <li v-for="(item, position) in slides" :key="item.id" class="step">
          <span
            class="fill"
            :class="{
              seen: position < index || (position === index && !asks),
              telling: position === index && isTelling,
            }"
            :style="{ animationDuration: `${beatsOf(item).end}ms` }"
            @animationend="endTelling"
          />
        </li>
      </ol>
      <p class="sr-only">slide {{ index + 1 }} of {{ slides.length }}</p>
      <button
        type="button"
        class="control"
        aria-label="sound"
        :aria-pressed="sound"
        @click="toggleSound"
      >
        <span :class="sound ? 'i-lucide:volume-2' : 'i-lucide:volume-x'" aria-hidden="true" />
      </button>
      <a
        :href="props.overviewHref"
        :data-open-now="opensYearAhead ? '' : null"
        class="control"
        aria-label="close the story"
        @click="leaveByLink($event, props.overviewHref)"
      >
        <span class="i-lucide:x" aria-hidden="true" />
      </a>
    </header>

    <StoryFooter
      :slide="slide"
      :mode="mode"
      :at-end="index === last"
      :sound="sound"
      :now-playing="nowPlaying"
      :overview-href="props.overviewHref"
      :share-url="props.shareUrl"
      :share-footer="props.shareFooter"
      @previous="go(index - 1)"
      @next="goOn"
      @start="start"
    />
  </section>
</template>

<style scoped>
/* The story covers the page, and the space kept for its scrollbar too. */
:global(html:has([data-story])) {
  overflow: hidden;
  scrollbar-gutter: auto;
}

.story {
  --story-gutter: clamp(1rem, 4vw, 3.5rem);
  --story-inset: 5rem var(--story-gutter) 5.5rem;
  --story-ink: var(--fg);

  position: fixed;
  z-index: 50;
  overflow: hidden;
  background-color: var(--story-paper);
  color: var(--story-ink);
  font-family: var(--font-mono, monospace);
  inset: 0;
  touch-action: pan-y pinch-zoom;
}

@media (orientation: landscape) and (height < 32rem) {
  .story {
    --story-inset: 3.75rem var(--story-gutter) 4.5rem;
  }
}

.story:not(.dark) {
  --story-ink: oklch(0.17 0.02 270);
}

/* Set on each backdrop too, so the one that leaves keeps its colour. */
.dark {
  --story-paper: var(--surface);
}

.blue {
  --story-paper: var(--accent-fill);
}

.rose {
  --story-paper: oklch(0.74 0.16 12);
}

.gold {
  --story-paper: oklch(0.83 0.15 85);
}

.violet {
  --story-paper: oklch(0.75 0.13 295);
}

/* The controls inside the stage take the pointer back. */
.stage {
  position: absolute;
  z-index: 2;
  inset: 0;
  pointer-events: none;
}

.tap {
  position: absolute;
  z-index: 1;
  inset-block: 0;
  -webkit-tap-highlight-color: transparent;
}

.back {
  inset-inline: 0 67%;
  cursor: w-resize;
}

.forward {
  inset-inline: 33% 0;
  cursor: e-resize;
}

.top {
  position: absolute;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  inset: 0 0 auto;
  padding: 0.75rem calc(var(--story-gutter) - 0.75rem) 0 var(--story-gutter);
}

.progress {
  display: flex;
  flex: 1;
  gap: 0.25rem;
  margin-inline-end: 0.75rem;
}

.step {
  overflow: hidden;
  block-size: 3px;
  flex: 1;
  border-radius: 999px;
  background: color-mix(in oklab, currentColor 30%, transparent);
}

.fill {
  display: block;
  block-size: 100%;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: 0;
}

.seen {
  transform: none;
}

.control {
  display: grid;
  inline-size: 2.75rem;
  block-size: 2.75rem;
  border-radius: 50%;
  font-size: 1.25rem;
  place-items: center;
}

.control:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}

@media (hover: hover) and (pointer: fine) {
  .control:hover {
    background: color-mix(in oklab, currentColor 15%, transparent);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .stage {
    animation: appear 0.2s var(--ease-out);
  }

  .telling {
    animation: fill linear;
  }

  .opens {
    animation: iris 0.6s var(--ease-out);
  }
}

@keyframes fill {
  from {
    transform: scaleX(0);
  }
}

/* The way an old film opens. */
@keyframes iris {
  from {
    clip-path: circle(0);
  }

  to {
    clip-path: circle(75%);
  }
}

@keyframes appear {
  from {
    opacity: 0;
  }
}
</style>
