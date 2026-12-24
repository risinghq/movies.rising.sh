import { computed, reactive } from "vue";

export type ClipState = "idle" | "loading" | "playing" | "paused" | "failed";

const player = reactive({ src: "", state: "idle" as ClipState, progress: 0 });

// One element for every clip, so starting one stops the other.
let element: HTMLAudioElement | undefined;

function createElement(): HTMLAudioElement {
  const audio = new Audio();
  audio.addEventListener("playing", () => (player.state = "playing"));
  audio.addEventListener("waiting", () => (player.state = "loading"));
  audio.addEventListener("pause", () => (player.state = "paused"));
  audio.addEventListener("error", () => (player.state = "failed"));
  audio.addEventListener("timeupdate", () => {
    player.progress = audio.duration ? audio.currentTime / audio.duration : 0;
  });
  audio.addEventListener("ended", () => {
    player.state = "idle";
    player.progress = 0;
  });
  return audio;
}

function start(src: string) {
  element ??= createElement();
  if (player.src !== src || player.state === "failed") {
    element.src = src;
    player.src = src;
    player.progress = 0;
  }
  player.state = "loading";
  element.play().catch((error: DOMException) => {
    // A pause or another clip interrupts the promise. That is not a failure.
    if (error.name !== "AbortError" && player.src === src) player.state = "failed";
  });
}

/** Plays a clip from a click. Browsers refuse sound that no one asked for. */
export function playClip(src: string) {
  const active = player.src === src && ["loading", "playing"].includes(player.state);
  if (!active) start(src);
}

export function useClip(src: string) {
  const state = computed<ClipState>(() => (player.src === src ? player.state : "idle"));
  const progress = computed(() => (player.src === src ? player.progress : 0));
  const active = computed(() => state.value === "loading" || state.value === "playing");

  function pause() {
    if (active.value) element?.pause();
  }

  function toggle() {
    if (active.value) pause();
    else start(src);
  }

  return { state, progress, active, toggle, pause };
}
