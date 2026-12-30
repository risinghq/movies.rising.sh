import { computed, onBeforeUnmount, reactive, ref, watch } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import { clipSeconds } from "@/shared/spoken-words";
import { pauseClip, playClip, player, stopClip, type ClipState } from "./useClipPlayer";

// A breath between two quotes, so they do not sound like one conversation.
const GAP_MS = 450;

export type QuoteSequence = ReturnType<typeof useQuoteSequence>;

/** Plays a film's quotes one after another. The list must hold at least one. */
export function useQuoteSequence(quotes: () => readonly HeardQuote[]) {
  const index = ref(0);
  const isBetweenQuotes = ref(false);
  let gap: ReturnType<typeof setTimeout> | undefined;

  const count = computed(() => quotes().length);
  const current = computed(() => quotes()[index.value]);
  const hasNext = computed(() => index.value + 1 < count.value);

  // Every sequence shares one player, which another may have taken.
  const ownsPlayer = computed(() => player.src === current.value.clip.src);
  const state = computed<ClipState>(() => (ownsPlayer.value ? player.state : "idle"));
  const seconds = computed(() => (ownsPlayer.value ? player.seconds : 0));

  const isDone = computed(() => state.value === "ended" && !hasNext.value);
  const isPlaying = computed(
    () =>
      ["loading", "playing"].includes(state.value) || (isBetweenQuotes.value && ownsPlayer.value),
  );
  /** Whether the words follow the voice, instead of showing the whole quote. */
  const isSpoken = computed(() => state.value !== "idle" && !isDone.value);
  const progress = computed(() =>
    isDone.value ? 1 : Math.min(1, seconds.value / clipSeconds(current.value.clip.loudness)),
  );

  function endGap() {
    clearTimeout(gap);
    isBetweenQuotes.value = false;
  }

  function playCurrent() {
    playClip(current.value.clip.src);
  }

  function stop() {
    endGap();
    if (ownsPlayer.value) stopClip();
  }

  function moveTo(next: number) {
    if (next < 0 || next >= count.value) return;
    const keepsPlaying = isPlaying.value;
    stop();
    index.value = next;
    if (keepsPlaying) playCurrent();
  }

  function play() {
    if (isDone.value) index.value = 0;
    playCurrent();
  }

  function playFrom(position: number, startSeconds: number) {
    endGap();
    index.value = position;
    playClip(current.value.clip.src, startSeconds);
  }

  function pause() {
    if (!isBetweenQuotes.value) return pauseClip();
    stop();
    index.value += 1;
  }

  function playNextAfterGap() {
    isBetweenQuotes.value = true;
    gap = setTimeout(() => {
      if (ownsPlayer.value) moveTo(index.value + 1);
      else endGap();
    }, GAP_MS);
  }

  watch(state, (now) => {
    if (now === "ended" && hasNext.value) playNextAfterGap();
  });
  onBeforeUnmount(stop);

  return reactive({
    index,
    count,
    current,
    hasNext,
    state,
    seconds,
    progress,
    isDone,
    isPlaying,
    isSpoken,
    play,
    playFrom,
    pause,
    stop,
    toggle: () => (isPlaying.value ? pause() : play()),
    previous: () => moveTo(index.value - 1),
    next: () => moveTo(index.value + 1),
  });
}
