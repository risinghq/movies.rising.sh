/** Turns a sideways finger drag on the story into a step. The slide follows the finger. */

const DECIDE_PX = 8;
const TURN_SHARE = 0.25;
const FLICK_PX_PER_MS = 0.4;
const SPEED_WINDOW_MS = 100;
const EDGE_GIVE = 0.25;
const SETTLE = { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

export type SwipeStep = 1 | -1;

type Point = { x: number; at: number };
type Drag = { id: number; x: number; y: number; isSideways: boolean; trail: Point[] };

/** The step that a released drag asks for. `trail` holds the latest moves. */
export function stepOfRelease(
  distance: number,
  width: number,
  trail: readonly Point[],
): SwipeStep | null {
  const direction: SwipeStep = distance < 0 ? 1 : -1;
  if (Math.abs(distance) >= width * TURN_SHARE) return direction;

  const first = trail[0];
  const latest = trail.at(-1);
  if (!first || !latest || latest.at === first.at) return null;

  const speed = (latest.x - first.x) / (latest.at - first.at);
  const flicksOnward = Math.sign(speed) === Math.sign(distance);
  return flicksOnward && Math.abs(speed) >= FLICK_PX_PER_MS ? direction : null;
}

export function createSwipe(options: {
  /** The slide on stage. Each slide has its own element, so a moved one leaves as it is. */
  stage: () => HTMLElement | null;
  /** Whether a step that way puts another slide on stage. */
  leaves: (step: SwipeStep) => boolean;
  onStep: (step: SwipeStep) => void;
}) {
  let drag: Drag | null = null;

  function moveStage(distance: number) {
    const stage = options.stage();
    if (!stage) return;
    const step: SwipeStep = distance < 0 ? 1 : -1;
    const shift = options.leaves(step) ? distance : distance * EDGE_GIVE;
    stage.style.transform = `translateX(${shift}px)`;
  }

  function settle() {
    const stage = options.stage();
    if (!stage?.style.transform) return;
    const from = stage.style.transform;
    stage.style.transform = "";
    stage.animate({ transform: [from, "none"] }, SETTLE);
  }

  function down(event: PointerEvent) {
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      isSideways: false,
      trail: [],
    };
  }

  function move(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const distance = event.clientX - drag.x;

    if (!drag.isSideways) {
      const drop = Math.abs(event.clientY - drag.y);
      if (Math.max(Math.abs(distance), drop) < DECIDE_PX) return;
      if (drop >= Math.abs(distance)) return cancel();
      drag.isSideways = true;
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
    }

    const recent = drag.trail.filter(({ at }) => event.timeStamp - at <= SPEED_WINDOW_MS);
    drag.trail = [...recent, { x: event.clientX, at: event.timeStamp }];
    moveStage(distance);
  }

  function up(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    const { x, isSideways, trail } = drag;
    drag = null;
    if (!isSideways) return;

    ignoreClickOfThisDrag();
    const moves = trail.filter(({ at }) => event.timeStamp - at <= SPEED_WINDOW_MS);
    const width = (event.currentTarget as Element).clientWidth;
    const step = stepOfRelease(event.clientX - x, width, moves);
    if (!step || !options.leaves(step)) settle();
    if (step) options.onStep(step);
  }

  function cancel() {
    drag = null;
    settle();
  }

  return { down, move, up, cancel };
}

// A drag that ends on a link or an answer must not press it. Most touch drags send no click, so
// the guard goes at once.
function ignoreClickOfThisDrag() {
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };

  addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => removeEventListener("click", stop, { capture: true }), 0);
}
