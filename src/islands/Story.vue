<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import type { WrappedSummary } from "@/domain/insights/wrapped";
import StorySlide from "@/components/wrapped/StorySlide.vue";
import StoryFooter from "@/components/wrapped/StoryFooter.vue";
import { buildStory, type StoryTone } from "@/components/wrapped/story";
import { soundtrackFor, type SoundtrackClip } from "@/components/wrapped/story-music";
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

const TINTS: Record<StoryTone, string> = {
  violet: "#a78bfa",
  ember: "#fb923c",
  moss: "#4ade80",
  coral: "#fb7185",
  tide: "#38bdf8",
  orchid: "#e879f9",
  gold: "#facc15",
};

const slides = computed(() => buildStory(props.wrapped));
const index = ref(0);
const last = computed(() => slides.value.length - 1);
const slide = computed(() => slides.value[index.value]);
const tint = computed(() => TINTS[slide.value?.tone ?? "violet"]);

// The slide on stage. It fades before the next one takes its place.
const shown = ref(slide.value);
const stage = useTemplateRef<HTMLElement>("stage");

async function leaveStage() {
  const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!isStill) await stage.value?.animate({ opacity: 0 }, 200).finished;
}

watch(slide, async () => {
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
const teaser = computed(
  () => Boolean(slide.value?.guess) && picks.value[slide.value!.id] === undefined,
);
const pick = computed(() => picks.value[shown.value?.id ?? ""] ?? null);

function choose(option: number) {
  if (teaser.value && slide.value) picks.value = { ...picks.value, [slide.value.id]: option };
}

const nowPlaying = ref<SoundtrackClip | null>(null);

watch([slide, sound], async ([current, on]) => {
  nowPlaying.value = null;
  const title = on ? current?.musicTitle : undefined;
  if (!title) return setMusic(null);
  const clip = await soundtrackFor(title);
  if (slide.value !== current || !sound.value) return;
  nowPlaying.value = clip;
  setMusic(clip?.src ?? null);
});

function go(next: number) {
  if (next > index.value && teaser.value) return choose(-1);
  const target = Math.min(Math.max(next, 0), last.value);
  if (sound.value) {
    startAmbient();
    if (target !== index.value && target === last.value) playFinishSound();
  }
  index.value = target;
  history.replaceState(null, "", `#${slides.value[index.value]?.id ?? ""}`);
}

function onKey(event: KeyboardEvent) {
  if (event.key === "ArrowRight" || event.key === " ") {
    event.preventDefault();
    go(index.value + 1);
  } else if (event.key === "ArrowLeft") {
    go(index.value - 1);
  }
}

onMounted(() => {
  const start = slides.value.findIndex((item) => `#${item.id}` === location.hash);
  if (start > 0) index.value = start;
  sound.value = soundWasEnabled();
  window.addEventListener("keydown", onKey);
  document.documentElement.style.overflow = "hidden";
});
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKey);
  setMusic(null);
  stopAmbient();
  document.documentElement.style.overflow = "";
});
</script>

<template>
  <section
    v-if="slide"
    class="fixed inset-0 z-50 flex justify-center overflow-hidden bg-black"
    aria-roledescription="story"
    aria-label="Your year as a story"
  >
    <div
      class="pointer-events-none absolute inset-0 transition-colors duration-700"
      :style="{
        background: `radial-gradient(circle at 50% 20%, ${tint}55, transparent 60%), radial-gradient(circle at 50% 110%, ${tint}33, transparent 55%)`,
      }"
    />

    <div class="relative flex h-full w-full max-w-[28rem] flex-col">
      <ol class="relative z-10 flex gap-1 px-3 pt-3" aria-hidden="true">
        <li
          v-for="(item, position) in slides"
          :key="item.id"
          class="h-1 flex-1 rounded-full transition-colors duration-300"
          :style="{ background: position <= index ? tint : 'rgb(255 255 255 / 0.2)' }"
        />
      </ol>

      <header class="relative z-30 flex items-center justify-between px-4 pt-3 text-xs font-mono">
        <span class="text-white/60">{{ index + 1 }} / {{ slides.length }}</span>
        <span class="flex items-center gap-1">
          <button
            type="button"
            class="rounded-full px-3 py-2 text-white/80"
            :aria-pressed="sound"
            @click="toggleSound"
          >
            sound {{ sound ? "on" : "off" }}
          </button>
          <a
            :href="props.overviewHref"
            class="rounded-full px-3 py-2 text-white/80"
            aria-label="Close story"
          >
            close ✕
          </a>
        </span>
      </header>

      <div
        v-if="shown"
        :key="shown.id"
        ref="stage"
        class="stage pointer-events-none relative z-30 flex flex-1 items-center justify-center px-6"
      >
        <StorySlide :slide="shown" :tint="tint" :pick="pick" @pick="choose" />
      </div>

      <button
        type="button"
        class="absolute inset-y-24 left-0 z-20 w-1/3 cursor-w-resize outline-none"
        aria-label="Previous"
        :disabled="index === 0"
        @click="go(index - 1)"
      />
      <button
        type="button"
        class="absolute inset-y-24 right-0 z-20 w-2/3 cursor-e-resize outline-none"
        aria-label="Next"
        :disabled="index === last"
        @click="go(index + 1)"
      />

      <StoryFooter
        :slide="slide"
        :tint="tint"
        :teaser="teaser"
        :at-end="index === last"
        :now-playing="nowPlaying"
        :overview-href="props.overviewHref"
        :share-url="props.shareUrl"
        :share-footer="props.shareFooter"
      />
    </div>
  </section>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .stage {
    animation:
      appear 0.2s ease,
      settle 0.3s cubic-bezier(0.22, 1, 0.36, 1);
  }
}

@keyframes appear {
  from {
    opacity: 0;
  }
}

@keyframes settle {
  from {
    transform: scale(0.96) translateY(16px);
  }
}
</style>
