/** Shows what a `data-folded` part holds back in its `data-rest` elements. */
export function unfold(button: HTMLButtonElement) {
  const part = button.closest("[data-folded]");
  if (!part) return;

  const rest = [...part.querySelectorAll("[data-rest]")];
  const firstHidden = rest.find((item) => item.getClientRects().length === 0);
  part.removeAttribute("data-folded");
  button.remove();
  // The button had the focus, and what it brought starts here.
  firstHidden?.querySelector("a")?.focus({ preventScroll: true });
}

const clippedText = (button: Element) => button.previousElementSibling as HTMLElement;

export function toggleClipped(button: HTMLButtonElement) {
  const isOpen = clippedText(button).toggleAttribute("data-open");
  button.setAttribute("aria-expanded", String(isOpen));
  button.textContent = isOpen ? "less" : "more";
}

/** Offers "more" only under a text that does not fit its lines. */
export function watchClippedTexts() {
  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target.hasAttribute("data-open")) continue;
      const button = target.nextElementSibling as HTMLButtonElement;
      button.hidden = target.scrollHeight <= target.clientHeight + 1;
    }
  });

  for (const button of document.querySelectorAll('[data-press="toggle-clipped"]')) {
    sizes.observe(clippedText(button));
  }
}
