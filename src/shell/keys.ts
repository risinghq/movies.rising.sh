import { openIsland } from "@/pages-runtime/islands";
import { searchField } from "./search-field";

const { dataset } = document.documentElement;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.matches("input, textarea, select") || target.isContentEditable);

const isPaletteKey = (event: KeyboardEvent) =>
  event.key.toLowerCase() === "k" &&
  (event.metaKey || event.ctrlKey) &&
  !event.altKey &&
  !event.shiftKey;

function press(event: KeyboardEvent) {
  if (event.isComposing) return;

  if (isPaletteKey(event)) void openIsland("CommandPalette");
  else if (isTyping(event.target)) return;
  else if (event.key === "?") dataset.kbdHints = "true";
  else if (event.key === "/" && !event.ctrlKey && !event.metaKey) searchField()?.focus();
  else return;

  event.preventDefault();
}

function release(event: KeyboardEvent) {
  if (event.key === "?") dataset.kbdHints = "";
}

/** ⌘K opens the palette, `/` goes to the search field, `?` lights up the hints. */
export function listenToKeys() {
  document.addEventListener("keydown", press);
  document.addEventListener("keyup", release);
}
