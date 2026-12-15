const STORAGE_KEY = "movies:story-sound";
const FADE_MS = 500;

export function soundWasEnabled(): boolean {
  return localStorage.getItem(STORAGE_KEY) === "on";
}

export function rememberSound(on: boolean): void {
  localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
}

// The files carry their own level: iOS ignores a volume the page sets, so a
// level set in code would be right on desktop and loud on an iPhone.
const elements = new Map<string, HTMLAudioElement>();

// One element per file for the whole visit. A browser that unlocked it with a
// tap keeps it unlocked, and a tick restarts instead of allocating another.
function element(src: string): HTMLAudioElement {
  let audio = elements.get(src);
  if (!audio) {
    audio = new Audio(src);
    elements.set(src, audio);
  }
  return audio;
}

function pageCanSetVolume(): boolean {
  const probe = document.createElement("audio");
  probe.volume = 0.5;
  return probe.volume !== 1;
}

let ambientWanted = false;
let fade = 0;

function pad(): HTMLAudioElement {
  const audio = element("/sounds/pad.mp3");
  audio.loop = true;
  return audio;
}

// A cut ends on a click. Where the page cannot set volume the pad just pauses.
function fadeOutAndPause(audio: HTMLAudioElement, id: number): void {
  if (audio.paused) return;
  if (!pageCanSetVolume()) {
    audio.pause();
    return;
  }
  const start = performance.now();
  const step = (now: number) => {
    if (id !== fade) return;
    const progress = Math.min(1, Math.max(0, (now - start) / FADE_MS));
    audio.volume = 1 - progress;
    if (progress < 1) requestAnimationFrame(step);
    else audio.pause();
  };
  requestAnimationFrame(step);
}

function syncAmbient(): void {
  const audio = pad();
  fade += 1;
  if (ambientWanted && !document.hidden) {
    audio.volume = 1;
    void audio.play().catch(() => {});
    return;
  }
  fadeOutAndPause(audio, fade);
}

let visibilityHooked = false;

// Browsers refuse audio before a tap or key press, so the first call must come
// from one. The pad fades in and out inside the file, so its loop does not click.
export function startAmbient(): void {
  if (!visibilityHooked) {
    document.addEventListener("visibilitychange", syncAmbient);
    visibilityHooked = true;
  }
  ambientWanted = true;
  syncAmbient();
}

export function stopAmbient(): void {
  ambientWanted = false;
  syncAmbient();
}

// The last slide gets its own chime; every other slide a tick.
export function playSlideSound(final: boolean): void {
  const audio = element(final ? "/sounds/finish.mp3" : "/sounds/tick.mp3");
  audio.currentTime = 0;
  void audio.play().catch(() => {});
}
