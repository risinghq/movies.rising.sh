import { LAST_WRITE_COOKIE } from "@/shared/last-write";

const root = document.documentElement;

const FAR_DOWN = 400;

/** Offers the way back up once the top is out of reach. */
export function followScroll() {
  const mark = () => root.toggleAttribute("data-far-down", scrollY > FAR_DOWN);
  addEventListener("scroll", mark, { passive: true });
  mark();
}

/** Replays the strike of the logo. One already running finishes first. */
export function strikeLogo() {
  const home = document.querySelector("[data-strikes]");

  function strike() {
    const animations = home!.getAnimations({ subtree: true });
    if (animations.some((animation) => animation.playState === "running")) return;

    for (const animation of animations) {
      animation.currentTime = 0;
      animation.play();
    }
  }

  home?.addEventListener("pointerenter", strike);
  home?.addEventListener("focus", strike);
}

/** Marks the page while the next one loads. The layout draws the bar. */
export function showLeaving() {
  window.navigation?.addEventListener("navigate", ({ destination, downloadRequest }) => {
    const leaves = !destination.sameDocument && downloadRequest === null;
    if (leaves) root.dataset.leaving = "";
  });
  addEventListener("pageshow", () => delete root.dataset.leaving);
}

/** Changes with everything this browser saves on the server. */
export const lastWrite = () =>
  document.cookie.split("; ").find((cookie) => cookie.startsWith(`${LAST_WRITE_COOKIE}=`));

/**
 * The browser keeps the page behind Back as it was left. When something was saved
 * since, on any page, that copy is out of date.
 */
export function reloadStalePage() {
  let seen = lastWrite();

  addEventListener("pagehide", () => {
    seen = lastWrite();
  });
  addEventListener("pageshow", ({ persisted }) => {
    if (persisted && lastWrite() !== seen) location.reload();
  });
  // Opened ahead, unseen, and shown after something was saved.
  document.addEventListener("prerenderingchange", () => {
    if (lastWrite() !== seen) location.reload();
  });
}
