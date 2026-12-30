import { reactive, readonly } from "vue";
import { countQuoteFinished, countQuotePlayed } from "@/composables/usageCounts";

export type ClipState = "idle" | "loading" | "playing" | "paused" | "ended" | "failed";

const now = reactive({ src: "", state: "idle" as ClipState, seconds: 0 });

/** The clip being heard. There is one for the whole page. */
export const player = readonly(now);

// One element for every clip, so starting one stops the other. It also keeps
// the permission to play that a phone gives after the first tap.
let element: HTMLAudioElement | undefined;

// `playing` also fires after a pause or a wait for data. Only a start counts.
let startsOver = false;

/** Reads the time on every frame. `timeupdate` comes too rarely to follow words. */
function followTime() {
  if (!element || now.state !== "playing") return;
  now.seconds = element.currentTime;
  requestAnimationFrame(followTime);
}

function createElement(): HTMLAudioElement {
  const audio = new Audio();
  audio.addEventListener("playing", () => {
    now.state = "playing";
    followTime();

    if (startsOver) countQuotePlayed();
    startsOver = false;
  });
  audio.addEventListener("waiting", () => (now.state = "loading"));
  audio.addEventListener("pause", () => {
    // The event comes late: the clip may be stopped or playing again by then.
    if (now.src && audio.paused) now.state = "paused";
  });
  audio.addEventListener("error", () => {
    if (now.src) now.state = "failed";
  });
  // The quote goes out of sight with its tab.
  addEventListener("panelleave", stopClip);
  audio.addEventListener("ended", () => {
    now.state = "ended";
    startsOver = true;
    countQuoteFinished();
  });
  return audio;
}

/**
 * Plays a clip from a second of it, or goes on with it where it was paused. Call it
 * from a click.
 */
export function playClip(src: string, startSeconds?: number) {
  element ??= createElement();
  if (now.src !== src || now.state === "failed") {
    element.src = src;
    now.src = src;
    startsOver = true;
  }
  if (startSeconds !== undefined) element.currentTime = startSeconds;
  now.state = "loading";
  now.seconds = element.ended ? 0 : element.currentTime;

  element.play().catch((error: DOMException) => {
    // A pause or another clip interrupts the promise. That is not a failure.
    if (error.name !== "AbortError" && now.src === src) now.state = "failed";
  });
}

export function pauseClip() {
  element?.pause();
}

/** Ends the clip, so nothing on the page is playing or paused. */
export function stopClip() {
  element?.pause();
  now.src = "";
  now.state = "idle";
  now.seconds = 0;
}
