<script setup lang="ts">
import { Link } from "@void/vue";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { WrappedSummary } from "@/domain/insights/wrapped";
import StorySlide from "./StorySlide.vue";
import { buildStory, type StoryTone } from "./story";

const props = defineProps<{ wrapped: WrappedSummary; overviewHref: string }>();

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

function go(next: number) {
  index.value = Math.min(Math.max(next, 0), last.value);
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
  window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <section
    v-if="slide"
    class="relative flex min-h-[32rem] flex-col overflow-hidden rounded-xl border border-border bg-bg-subtle"
    aria-roledescription="story"
    aria-label="Your year as a story"
  >
    <div
      class="pointer-events-none absolute inset-0 opacity-20 transition-colors duration-500"
      :style="{ background: `radial-gradient(circle at 50% 0%, ${tint}, transparent 65%)` }"
    />

    <ol class="relative z-10 flex gap-1 p-3" aria-hidden="true">
      <li
        v-for="(item, position) in slides"
        :key="item.id"
        class="h-1 flex-1 rounded-full transition-colors duration-300"
        :style="{ background: position <= index ? tint : 'var(--color-border, #3f3f46)' }"
      />
    </ol>

    <Transition name="slide" mode="out-in">
      <div :key="slide.id" class="relative z-10 flex flex-1 items-center justify-center px-6 py-8">
        <StorySlide :slide="slide" :tint="tint" />
      </div>
    </Transition>

    <button
      type="button"
      class="absolute inset-y-12 left-0 z-20 w-1/4 cursor-w-resize"
      aria-label="Previous"
      :disabled="index === 0"
      @click="go(index - 1)"
    />
    <button
      type="button"
      class="absolute inset-y-12 right-0 z-20 w-1/4 cursor-e-resize"
      aria-label="Next"
      :disabled="index === last"
      @click="go(index + 1)"
    />

    <footer class="relative z-30 flex items-center justify-between px-4 pb-3 text-xs font-mono">
      <span class="text-fg-subtle">{{ index + 1 }} / {{ slides.length }} · ← → or space</span>
      <Link v-if="index === last" :href="props.overviewHref" class="text-accent">
        see everything →
      </Link>
    </footer>
  </section>
</template>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.slide-enter-from {
  opacity: 0;
  transform: translateY(12px);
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
