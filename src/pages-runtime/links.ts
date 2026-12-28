// Every link of the site is a plain `<a>`. One listener on the window visits the
// page of the link that was pressed, and gets it ahead while a pointer rests on it,
// so no link costs a component.

type Router = {
  visit: (href: string) => unknown;
  prefetch: (href: string) => unknown;
};

const REST_BEFORE_PREFETCH = 75;

type Connection = { saveData?: boolean; effectiveType?: string };

function isSavingData() {
  const { connection } = navigator as Navigator & { connection?: Connection };
  return connection?.saveData === true || /2g$/.test(connection?.effectiveType ?? "");
}

/** The link around an event's target, when it leads to a page of this site. */
function pageLink({ target }: Event) {
  const link = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link || link.origin !== location.origin) return null;
  if (link.hasAttribute("download") || !["", "_self"].includes(link.target)) return null;

  // The browser scrolls to a part of the same page by itself.
  return link.getAttribute("href")!.startsWith("#") ? null : link;
}

const isPlainPress = (event: MouseEvent) =>
  event.button === 0 && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);

const pagePath = (link: HTMLAnchorElement) => link.pathname + link.search + link.hash;

export function followLinks(router: Router) {
  let resting: ReturnType<typeof setTimeout> | undefined;
  let restingOn: HTMLAnchorElement | null = null;

  function visit(event: MouseEvent) {
    const link = pageLink(event);
    if (!link || event.defaultPrevented || !isPlainPress(event)) return;

    event.preventDefault();
    router.visit(pagePath(link));
  }

  function prefetch(event: Event) {
    const link = pageLink(event);
    if (!link || isSavingData() || link.pathname + link.search === location.pathname + location.search)
      return;

    router.prefetch(pagePath(link));
  }

  function rest(event: Event) {
    const link = pageLink(event);
    if (link === restingOn) return;

    clearTimeout(resting);
    restingOn = link;
    if (link) resting = setTimeout(prefetch, REST_BEFORE_PREFETCH, event);
  }

  // On the window, so a component's own click handler can prevent the visit first.
  window.addEventListener("click", visit);
  window.addEventListener("mouseover", rest, { passive: true });
  window.addEventListener("focusin", prefetch);
  window.addEventListener("touchstart", prefetch, { passive: true });
}
