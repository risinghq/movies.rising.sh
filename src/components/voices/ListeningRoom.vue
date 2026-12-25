<script setup lang="ts">
import { onMounted, ref, useId } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import type { QuoteSequence } from "@/composables/useQuoteSequence";
import { tmdbImage } from "@/shared/tmdb-image";
import PlayButton from "./PlayButton.vue";
import QuoteSegments from "./QuoteSegments.vue";
import QuoteStep from "./QuoteStep.vue";
import SpokenQuote from "./SpokenQuote.vue";

defineProps<{
  sequence: QuoteSequence;
  quotes: readonly HeardQuote[];
  film: { title: string; posterPath: string | null };
  language: string;
  nextFilm?: string;
}>();
const emit = defineEmits<{ close: []; next: [] }>();

const dialog = ref<HTMLDialogElement | null>(null);
const playButton = ref<InstanceType<typeof PlayButton> | null>(null);
const titleId = useId();

function close() {
  dialog.value?.close();
}

function goToNextFilm() {
  // Closing first gives the focus back, so the next film can take it.
  close();
  emit("next");
}

onMounted(() => {
  dialog.value?.showModal();
  playButton.value?.focus();
});
</script>

<template>
  <dialog ref="dialog" :aria-labelledby="titleId" class="room" @close="emit('close')">
    <img v-if="film.posterPath" :src="tmdbImage(film.posterPath, 'w342')" alt="" class="backdrop" />

    <div class="content">
      <QuoteSegments :sequence="sequence" />

      <header class="flex items-center justify-between gap-4">
        <h2 :id="titleId" class="min-w-0 truncate text-sm font-medium">{{ film.title }}</h2>
        <button
          type="button"
          aria-label="close"
          class="-me-3 inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-ring"
          @click="close"
        >
          <span class="i-lucide:x size-5" aria-hidden="true" />
        </button>
      </header>

      <div class="talk">
        <SpokenQuote :sequence="sequence" :quotes="quotes" :language="language" />
      </div>

      <footer class="flex flex-col items-center gap-3 font-mono">
        <p role="status" class="text-xs text-fg-muted">
          {{ sequence.state === "failed" ? "the clip did not load" : "" }}
        </p>
        <button
          v-if="sequence.isDone && nextFilm"
          type="button"
          class="next focus-ring"
          @click="goToNextFilm"
        >
          next: {{ nextFilm }}
        </button>
        <div class="flex items-center gap-2">
          <QuoteStep v-if="sequence.count > 1" :sequence="sequence" to="previous" />
          <PlayButton
            ref="playButton"
            :sequence="sequence"
            :film-title="film.title"
            class="play focus-ring"
            @click="sequence.toggle"
          />
          <QuoteStep v-if="sequence.count > 1" :sequence="sequence" to="next" />
        </div>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
/* Dark in both themes, since it sits on a dimmed poster. */
.room {
  --room-accent: oklch(from var(--accent) max(l, 0.78) min(c, 0.15) h);
  --bg: oklch(0.171 0 0);
  --bg-muted: oklch(1 0 0 / 0.12);
  --bg-elevated: oklch(0.3 0 0);
  --fg: oklch(0.982 0 0);
  --fg-muted: oklch(0.83 0 0);
  --fg-subtle: oklch(0.76 0 0);
  --unsaid: oklch(0.7 0 0);
  --phrase-size: clamp(1.625rem, 1rem + 3.2vw, 2.25rem);
  --phrase-lines: 3;
  --face-size: 5.5rem;
  --speakers-direction: column;
  --speakers-align: start;

  position: fixed;
  inset: 0;
  overflow: hidden;
  inline-size: 100%;
  max-inline-size: none;
  block-size: 100dvh;
  max-block-size: none;
  margin: 0;
  background: var(--bg);
  color: var(--fg);
  color-scheme: dark;
}

.backdrop {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  filter: blur(20px) saturate(1.2) brightness(0.35);
  transform: scale(1.3);
}

.content {
  --accent: var(--room-accent);

  position: relative;
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr) auto;
  gap: 0.75rem;
  block-size: 100%;
  padding: 1rem 1.25rem max(1.5rem, env(safe-area-inset-bottom));
}

.talk {
  display: grid;
  align-content: safe center;
  overflow-y: auto;
  /* The scrolling box would cut the first face's ring at its edge. */
  margin-inline: -0.75rem;
  padding-inline: 0.75rem;
}

.play {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-inline-size: 8.75rem;
  block-size: 2.75rem;
  border-radius: 0.375rem;
  background: var(--fg);
  color: var(--bg);
  font-size: 0.8125rem;
}

.next {
  min-block-size: 2.75rem;
  border: 1px solid oklch(1 0 0 / 0.35);
  border-radius: 0.375rem;
  padding: 0.5rem 1.25rem;
  font-size: 0.8125rem;
}
</style>
