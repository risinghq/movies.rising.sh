/** Leaves the story for the page of its year without a wait for the server. */

/** The browser keeps the page behind this one whole, and Back shows it at once. */
function isBehind(href: string) {
  if (!("navigation" in window)) return false;
  const position = navigation.currentEntry?.index ?? 0;
  const behind = navigation.entries()[position - 1]?.url;
  return Boolean(behind) && new URL(behind!).pathname === new URL(href, location.href).pathname;
}

export function leaveStory(href: string) {
  if (isBehind(href)) history.back();
  else location.assign(href);
}

/** A plain press of the link leaves. Any other press, as for a new tab, stays the browser's. */
export function leaveByLink(event: MouseEvent, href: string) {
  const isPlain = !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
  if (!isPlain || !isBehind(href)) return;
  event.preventDefault();
  history.back();
}

/** Calls back once it is known that the story was not opened from the page of its year. */
export function whenOpenedElsewhere(href: string, act: () => void) {
  const check = () => {
    if (!isBehind(href)) act();
  };

  // Only some browsers open pages ahead, and TypeScript does not know the property yet.
  const isUnseen = "prerendering" in document && document.prerendering;
  if (isUnseen) document.addEventListener("prerenderingchange", check, { once: true });
  else check();
}
