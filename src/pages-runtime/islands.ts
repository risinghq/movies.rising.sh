import type { VaporComponent } from "vue";

// Starts the islands of a page: the parts that react. Neither Vue nor any
// component is loaded before the first of them has to start.

type Module = { default: VaporComponent };

const loaders = import.meta.glob<Module>("../islands/*.vue");

const loadComponent = (island: Element) =>
  loaders[`../islands/${island.getAttribute("name")}.vue`]();

type App = { unmount: () => void };

const running = new WeakMap<Element, Promise<App>>();

function run(island: Element) {
  const known = running.get(island);
  if (known) return known;

  const app = Promise.all([import("./hydrate"), loadComponent(island)]).then(
    ([{ hydrate }, component]) => hydrate(island, component.default),
  );
  // A lost connection must not leave the part dead: the next touch tries again.
  app.catch(() => running.delete(island));
  running.set(island, app);
  return app;
}

function groupOf(island: Element) {
  const group = island.getAttribute("group");
  return group ? [...document.querySelectorAll(`x-island[group="${group}"]`)] : [island];
}

/** Presses are held until every island of the group runs, so none misses what another changes. */
async function start(island: Element) {
  const group = groupOf(island);
  await Promise.all(group.map(run));
  for (const member of group) member.setAttribute("ready", "");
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

/** What is opened from elsewhere gets no hover or touch to start it early, so it starts in
 * the next idle time. One task for both the code and the start would hold up a scroll. */
async function prepare(island: Element) {
  await loadComponent(island);
  if (island.getAttribute("wake") === "call") whenIdle(() => void start(island));
}

/** Prepares the parts still asleep one by one, so a tap never waits behind them all. */
function prepareNext(asleep: Element[]) {
  const [island, ...rest] = asleep;
  if (!island) return;

  const next = () => whenIdle(() => prepareNext(rest));
  prepare(island).then(next, next); // A touch tries a lost one again.
}

/** Gets the code a tap will need before the tap, which a slow network would hold up. */
function prepareAhead(root: Document | Element) {
  const asleep = [...root.querySelectorAll("x-island:not([ready])")];
  const onePerName = new Map(asleep.map((island) => [island.getAttribute("name"), island]));

  const next = () => whenIdle(() => prepareNext([...onePerName.values()]));
  import("./hydrate").then(next, next);
}

function startAwake(root: Document | Element) {
  for (const island of root.querySelectorAll("x-island:not([ready])")) {
    const joinsRunning = groupOf(island).some((member) => member.hasAttribute("ready"));
    if (joinsRunning || island.getAttribute("wake") === "load") void start(island);
  }
}

/** Starts the islands of a part that joins the page after its load. */
export function startIslandsIn(part: Element) {
  startAwake(part);
  whenIdle(() => prepareAhead(part));
}

/** Ends the islands of a part that will not be shown again. */
export function stopIslandsIn(part: Element) {
  for (const island of part.querySelectorAll("x-island")) {
    void running.get(island)?.then((app) => app.unmount());
  }
}

export function startIslands() {
  startAwake(document);

  const passive = { capture: true, passive: true };
  for (const type of ["pointerover", "touchstart", "focusin"])
    addEventListener(type, wake, passive);
  addEventListener("click", keepPress, { capture: true });

  if (document.readyState === "complete") whenIdle(() => prepareAhead(document));
  else addEventListener("load", () => whenIdle(() => prepareAhead(document)), { once: true });
}
