<script setup lang="ts">
import { Link } from "@void/vue";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { WrappedSummary } from "@/domain/insights/wrapped";
import StorySlide from "./StorySlide.vue";
import StoryShare from "./StoryShare.vue";
import { buildStory, type StoryTone } from "./story";
import {
  playFinishSound,
  rememberSound,
  soundWasEnabled,
  startAmbient,
  stopAmbient,
} from "./story-sound";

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

const sound = ref(false);

function toggleSound() {
  sound.value = !sound.value;
  rememberSound(sound.value);
  if (sound.value) startAmbient();
  else stopAmbient();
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
          <Link
            :href="props.overviewHref"
            class="rounded-full px-3 py-2 text-white/80"
            aria-label="Close story"
          >
            close ✕
          </Link>
        </span>
      </header>

      <Transition name="slide" mode="out-in">
        <div :key="slide.id" class="relative z-10 flex flex-1 items-center justify-center px-6">
          <StorySlide :slide="slide" :tint="tint" />
        </div>
      </Transition>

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

      <footer
        class="relative z-30 flex flex-wrap items-center justify-center gap-2 px-4 pb-6 text-xs font-mono"
      >
        <StoryShare
          v-if="props.shareUrl"
          :slide="slide"
          :tint="tint"
          :url="props.shareUrl"
          :footer="props.shareFooter"
        />
        <Link
          v-if="index === last"
          :href="props.overviewHref"
          class="rounded-full border px-4 py-2"
          :style="{ borderColor: tint, color: tint }"
        >
          see everything →
        </Link>
        <span v-else-if="!props.shareUrl" class="py-2 text-white/40">tap or use ← →</span>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}
.slide-enter-from {
  opacity: 0;
  transform: scale(0.96) translateY(16px);
}
.slide-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .slide-enter-active,
  .slide-leave-active {
    transition: none;
  }
}
</style>
