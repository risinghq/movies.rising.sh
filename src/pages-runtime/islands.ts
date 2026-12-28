import type { VaporComponent } from "vue";

// Starts the islands of a page: the parts that react. Neither Vue nor any
// component is loaded before the first of them has to start.

type Module = { default: VaporComponent };

const loaders = import.meta.glob<Module>("../islands/*.vue");

const loadComponent = (island: Element) =>
  loaders[`../islands/${island.getAttribute("name")}.vue`]();

const started = new WeakMap<Element, Promise<void>>();

function start(island: Element) {
  const known = started.get(island);
  if (known) return known;

  const starting = Promise.all([import("./hydrate"), loadComponent(island)]).then(
    ([{ hydrate }, component]) => {
      hydrate(island, component.default);
      island.setAttribute("ready", "");
    },
  );
  // A lost connection must not leave the part dead: the next touch tries again.
  starting.catch(() => started.delete(island));
  started.set(island, starting);
  return starting;
}

const asleep = ({ target }: Event) =>
  target instanceof Element
    ? target.closest<HTMLElement>('x-island[wake="touch"]:not([ready])')
    : null;

function wake(event: Event) {
  const island = asleep(event);
  if (island) void start(island);
}

/** Holds a press on a part that is still starting, and presses again once it runs. */
function keepPress(event: MouseEvent) {
  const island = asleep(event);
  const control = island && (event.target as Element).closest<HTMLElement>("button, summary");
  if (!control) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  void start(island).then(() => control.click());
}

/** Starts a part that waits to be opened, then tells it to open. */
export async function openIsland(name: string) {
  const island = document.querySelector(`x-island[name="${name}"]`);
  if (!island) return;

  await start(island);
  dispatchEvent(new CustomEvent(`open:${name}`));
}

const whenIdle: (task: () => void) => void =
  "requestIdleCallback" in window
    ? (task) => requestIdleCallback(task)
    : (task) => setTimeout(task, 200);

/** Gets the parts still asleep one by one, so a tap never waits behind them all. */
function fetchNext(asleep: Element[]) {
  const [island, ...rest] = asleep;
  if (!island) return;

  const next = () => whenIdle(() => fetchNext(rest));
  loadComponent(island).then(next, next); // A touch tries a lost one again.
}

/** Gets the code a tap will need before the tap, which a slow network would hold up. */
function fetchAhead() {
  const asleep = [...document.querySelectorAll("x-island:not([ready])")];
  const onePerName = new Map(asleep.map((island) => [island.getAttribute("name"), island]));

  const next = () => whenIdle(() => fetchNext([...onePerName.values()]));
  import("./hydrate").then(next, next);
}

export function startIslands() {
  for (const island of document.querySelectorAll('x-island[wake="load"]')) void start(island);

  const passive = { capture: true, passive: true };
  for (const type of ["pointerover", "touchstart", "focusin"])
    addEventListener(type, wake, passive);
  addEventListener("click", keepPress, { capture: true });

  if (document.readyState === "complete") whenIdle(fetchAhead);
  else addEventListener("load", () => whenIdle(fetchAhead), { once: true });
}
