<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import type { WrappedSummary } from "@/domain/insights/wrapped";
import StorySlide from "@/components/wrapped/StorySlide.vue";
import StoryFooter from "@/components/wrapped/StoryFooter.vue";
import { buildStory } from "@/components/wrapped/story";
import { preloadPictures } from "@/components/wrapped/story-pictures";
import { firstSoundtrack, type SoundtrackClip } from "@/components/wrapped/story-music";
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
  overviewHref: string;
  shareUrl: string | null;
  shareFooter: string;
}>();

const LEAVE_MS = 140;

const slides = computed(() => buildStory(props.wrapped));
const index = ref(0);
const last = computed(() => slides.value.length - 1);
const slide = computed(() => slides.value[index.value]);

// The slide on stage. It fades before the next one takes its place.
const shown = ref(slide.value);
const stage = useTemplateRef<HTMLElement>("stage");

async function leaveStage() {
  const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (isStill) return;
  await stage.value?.animate({ opacity: 0 }, { duration: LEAVE_MS, fill: "forwards" }).finished;
}

function preloadNext() {
  const next = slides.value[index.value + 1];
  if (next) preloadPictures(next);
}

watch(slide, async () => {
  preloadNext();
  await leaveStage();
  shown.value = slide.value;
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

function go(next: number) {
  if (next > index.value && asks.value) return choose(-1);
  const target = Math.min(Math.max(next, 0), last.value);
  if (sound.value) {
    startAmbient();
    if (target !== index.value && target === last.value) playFinishSound();
  }

  index.value = target;
  history.replaceState(null, "", `#${slides.value[index.value]?.id ?? ""}`);
}

const KEYS: Record<string, () => void> = {
  ArrowRight: () => go(index.value + 1),
  ArrowLeft: () => go(index.value - 1),
  " ": () => go(index.value + 1),
  Escape: () => location.assign(props.overviewHref),
};

function onKey(event: KeyboardEvent) {
  const pressesControl = event.key === " " && (event.target as Element).closest?.("a, button");
  const act = KEYS[event.key];
  if (!act || pressesControl || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  act();
}

onMounted(() => {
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
  >
    <div class="tap back" @click="go(index - 1)" />
    <div class="tap forward" @click="go(index + 1)" />

    <div :key="shown.id" ref="stage" class="stage" aria-live="polite">
      <StorySlide :slide="shown" :pick="pick" @pick="choose" />
    </div>

    <header class="top">
      <ol class="progress" aria-hidden="true">
        <li
          v-for="(item, position) in slides"
          :key="item.id"
          class="step"
          :class="{ seen: position <= index }"
        />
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
      <a :href="props.overviewHref" class="control" aria-label="close the story">
        <span class="i-lucide:x" aria-hidden="true" />
      </a>
    </header>

    <StoryFooter
      :slide="slide"
      :asks="asks"
      :at-start="index === 0"
      :at-end="index === last"
      :now-playing="nowPlaying"
      :overview-href="props.overviewHref"
      :share-url="props.shareUrl"
      :share-footer="props.shareFooter"
      @previous="go(index - 1)"
      @next="go(index + 1)"
    />
  </section>
</template>

<style scoped>
/* The story covers the page, and the space kept for its scrollbar too. */
:global(html:has([data-story])) {
  overflow: hidden;
  scrollbar-gutter: auto;
}

/* `accent-color` paints nothing here. It hands the resolved accent to the share card. */
.story {
  --story-gutter: clamp(1rem, 4vw, 3.5rem);
  --story-inset: 5rem var(--story-gutter) 5.5rem;
  --story-paper: var(--surface);
  --story-ink: var(--fg);

  position: fixed;
  z-index: 50;
  overflow: hidden;
  accent-color: var(--accent);
  background-color: var(--story-paper);
  color: var(--story-ink);
  font-family: var(--font-mono, monospace);
  inset: 0;
  transition: background-color 0.3s var(--ease-out);
}

@media (orientation: landscape) and (height < 32rem) {
  .story {
    --story-inset: 3.75rem var(--story-gutter) 4.5rem;
  }
}

.story.accent {
  --story-paper: var(--accent-fill);
  --story-ink: var(--on-accent);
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
  block-size: 3px;
  flex: 1;
  border-radius: 999px;
  background: currentColor;
  opacity: 0.3;
  transition: opacity 0.3s var(--ease-out);
}

.seen {
  opacity: 1;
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
}

@keyframes appear {
  from {
    opacity: 0;
  }
}
</style>
