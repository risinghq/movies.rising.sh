import { openIsland } from "@/pages-runtime/islands";
import { modKeyText } from "@/shared/mod-key";
import { toggleClipped, unfold } from "./disclose";
import { clearSearch } from "./search-field";

/** Older browsers do not know `command` and `commandfor` on a button. */
const opensDialogs = "commandForElement" in HTMLButtonElement.prototype;

async function signOut() {
  await fetch("/api/auth/sign-out", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  location.assign("/login");
}

function runCommand(button: HTMLButtonElement) {
  const dialog = document.getElementById(button.getAttribute("commandfor")!) as HTMLDialogElement;
  if (button.getAttribute("command") === "show-modal") dialog.showModal();
  else dialog.close();
}

const ACTIONS: Record<string, (button: HTMLButtonElement) => unknown> = {
  "clear-search": clearSearch,
  "toggle-clipped": toggleClipped,
  "scroll-top": () => scrollTo({ top: 0 }),
  "sign-out": signOut,
  palette: () => openIsland("CommandPalette"),
  shortcuts: () => openIsland("ShortcutsDialog"),
  unfold,
};

function press({ target }: MouseEvent) {
  const button = target instanceof Element ? target.closest("button") : null;
  if (!button) return;

  if (!opensDialogs && button.hasAttribute("commandfor")) runCommand(button);

  const action = ACTIONS[button.dataset.press ?? ""];
  if (!action) return;
  // The menu the button is in would stay over what it opens.
  button.closest("dialog")?.close();
  action(button);
}

/** Runs the layout's buttons. `data-press` names what a button does. */
export function listenToPresses() {
  document.addEventListener("click", press);
}

/** The server cannot know the keyboard, so it writes ⌘. */
export function nameModKey() {
  for (const key of document.querySelectorAll("[data-mod-key]"))
    key.textContent = `${modKeyText()}K`;
}
