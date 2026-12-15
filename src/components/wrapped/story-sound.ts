const STORAGE_KEY = "movies:story-sound";

export function soundWasEnabled(): boolean {
  return localStorage.getItem(STORAGE_KEY) === "on";
}

export function rememberSound(on: boolean): void {
  localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
}

let context: AudioContext | null = null;

// A short soft pitch per slide, synthesised so no audio file is shipped or
// licensed. The audio context is created on the first call, which always
// follows a tap or key press, as browsers require.
export function playSlideTone(position: number, total: number): void {
  context ??= new AudioContext();
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  // A pentatonic climb across the story: it rises as the year unfolds.
  const scale = [0, 2, 4, 7, 9];
  const step = scale[position % scale.length] ?? 0;
  const octave = Math.floor((position / Math.max(1, total)) * 2);
  oscillator.frequency.value = 330 * 2 ** ((step + octave * 12) / 12);
  oscillator.type = "sine";
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.4);
}
