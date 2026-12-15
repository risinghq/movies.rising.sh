const STORAGE_KEY = "movies:story-sound";
const PAD_VOLUME = 0.25;
const TICK_VOLUME = 0.5;

export function soundWasEnabled(): boolean {
  return localStorage.getItem(STORAGE_KEY) === "on";
}

export function rememberSound(on: boolean): void {
  localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
}

let pad: HTMLAudioElement | null = null;
let ambientWanted = false;

function syncAmbient() {
  if (!pad) return;
  if (ambientWanted && !document.hidden) void pad.play().catch(() => {});
  else pad.pause();
}

// Browsers refuse audio before a tap or key press, so the first call must come
// from one. The pad is faded in and out inside the file, so its loop does not click.
export function startAmbient(): void {
  if (!pad) {
    pad = new Audio("/sounds/pad.mp3");
    pad.loop = true;
    pad.volume = PAD_VOLUME;
    document.addEventListener("visibilitychange", syncAmbient);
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
  const sound = new Audio(final ? "/sounds/finish.mp3" : "/sounds/tick.mp3");
  sound.volume = TICK_VOLUME;
  void sound.play().catch(() => {});
}
