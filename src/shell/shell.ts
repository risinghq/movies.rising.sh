import { watchClippedTexts } from "./disclose";
import { listenToKeys } from "./keys";
import { listenToPresses } from "./presses";
import { followScroll, reloadStalePage, showLeaving, strikeLogo } from "./page-life";

/** The parts of the layout that react. They are too small to be islands. */
export function startShell() {
  listenToKeys();
  listenToPresses();
  strikeLogo();
  followScroll();
  watchClippedTexts();
  showLeaving();
  reloadStalePage();
}
