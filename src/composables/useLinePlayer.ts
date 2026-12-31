import { onBeforeUnmount, shallowRef, watch } from "vue";
import { pauseClip, playClip, player, stopClip } from "./useClipPlayer";

type HeardLine = { startsAt: number; endsAt: number };

// The end of the line before, and a moment after, tell one voice from another.
const LEAD_SECONDS = 1.5;
const TAIL_SECONDS = 0.4;

/** Plays one line of a clip, with a little of what is around it. */
export function useLinePlayer<Line extends HeardLine>() {
  const current = shallowRef<{ src: string; line: Line }>();

  function isPlaying(line: Line) {
    return current.value?.line === line && ["loading", "playing"].includes(player.state);
  }

  function play(src: string, line: Line) {
    current.value = { src, line };
    playClip(src, Math.max(0, line.startsAt - LEAD_SECONDS));
  }

  function toggle(src: string, line: Line) {
    if (isPlaying(line)) pauseClip();
    else play(src, line);
  }

  watch(
    () => player.seconds,
    (seconds) => {
      const heard = current.value;
      if (!heard || player.src !== heard.src || player.state !== "playing") return;
      if (seconds >= heard.line.endsAt + TAIL_SECONDS) pauseClip();
    },
  );
  onBeforeUnmount(stopClip);

  return { isPlaying, play, toggle };
}
