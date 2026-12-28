/**
 * Goes to another page. Settles only when the browser shows this page again,
 * so a button that waits on it stays busy until the new page is there.
 */
export function leaveFor(href: string): Promise<void> {
  location.assign(href);
  return new Promise((shownAgain) => {
    addEventListener("pageshow", () => shownAgain(), { once: true });
  });
}
