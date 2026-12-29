import { lastWrite } from "@/shell/page-life";
import { bringProps } from "./island-props";
import { startIslandsIn, stopIslandsIn } from "./islands";

// Pages that share their top show it once. A `data-tabs` nav links them, and what
// differs is in a `data-tab-panel`. Going from one to another changes that panel and
// leaves the rest alone. Any trouble ends in a normal load of the page, and so does a
// browser without the Navigation API.

type Panel = { element: Element; title: string };

/** What the server had saved when a panel was asked for says whether it is out of date. */
type KnownPanel = { panel: Promise<Panel>; written: string | undefined };

const TABS = "[data-tabs]";
const PANEL = "[data-tab-panel]";

const addressOf = ({ pathname, search }: URL | Location | HTMLAnchorElement) => pathname + search;

/** A new release may no longer fit the page that is open. */
const assetsOf = (page: Document) =>
  [...page.querySelectorAll('script[src], link[rel="stylesheet"]')]
    .map((asset) => asset.getAttribute("src") ?? asset.getAttribute("href"))
    .join();

function followTabs(tabs: Element, firstPanel: Element) {
  const links = [...tabs.querySelectorAll("a")];
  const assets = assetsOf(document);
  const known = new Map<string, KnownPanel>();

  let shown = { address: addressOf(location), element: firstPanel };
  known.set(shown.address, {
    panel: Promise.resolve({ element: firstPanel, title: document.title }),
    written: lastWrite(),
  });

  const isTab = (pathname: string) => links.some((link) => link.pathname === pathname);

  async function fetchPanel(address: string): Promise<Panel> {
    const response = await fetch(address, { headers: { accept: "text/html" } });
    if (!response.ok || response.redirected) throw new Error("the tab has no page of its own");

    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const element = page.querySelector(PANEL);
    if (!element || assetsOf(page) !== assets) throw new Error("the tab is of another release");

    bringProps(element, page);
    return { element, title: page.title };
  }

  function forget(address: string) {
    const old = known.get(address);
    known.delete(address);
    old?.panel.then(({ element }) => stopIslandsIn(element)).catch(() => {});
  }

  /** The panel of a tab, asked for again when something was saved since. */
  function panelAt(address: string): Promise<Panel> {
    const written = lastWrite();
    const before = known.get(address);
    if (before && before.written === written) return before.panel;

    forget(address);
    const panel = fetchPanel(address);
    known.set(address, { panel, written });
    panel.catch(() => {
      if (known.get(address)?.panel === panel) known.delete(address);
    });
    return panel;
  }

  function show(address: string, { element, title }: Panel) {
    dispatchEvent(new Event("panelleave"));
    shown.element.replaceWith(element);
    shown = { address, element };
    document.title = title;
    startIslandsIn(element);
  }

  function markTab(pathname: string) {
    for (const link of links) {
      if (link.pathname === pathname) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  }

  async function goTo(url: URL, signal: AbortSignal) {
    const address = addressOf(url);
    markTab(url.pathname);

    if (address !== shown.address) {
      await panelAt(address);
      // Something may have been saved during the wait.
      const panel = await panelAt(address);
      if (signal.aborted) return;
      show(address, panel);
    }
    delete document.documentElement.dataset.leaving;
  }

  /** From far down one tab, the next one starts at its top. */
  function showTop() {
    if (tabs.getBoundingClientRect().top < 0) tabs.scrollIntoView({ behavior: "instant" });
  }

  function takeOver(event: NavigateEvent) {
    const url = new URL(event.destination.url);
    const travels = event.navigationType === "traverse";
    // A script that opens a page, as after signing out, wants all of it new.
    const isAsked = travels || (event.userInitiated && event.navigationType !== "reload");
    if (!isAsked || !event.canIntercept || event.hashChange || !isTab(url.pathname)) return;
    if (event.formData || event.downloadRequest !== null) return;

    const changesTab = url.pathname !== location.pathname;
    event.intercept({
      focusReset: "manual",
      scroll: travels ? "after-transition" : "manual",
      async handler() {
        try {
          await goTo(url, event.signal);
          if (changesTab && !travels && !event.signal.aborted) showTop();
        } catch {
          if (!event.signal.aborted) location.reload();
        }
      },
    });
  }

  function askAhead({ target }: Event) {
    const link = target instanceof Element ? target.closest("a") : null;
    if (!link || link.origin !== location.origin || !isTab(link.pathname)) return;

    const address = addressOf(link);
    if (address !== shown.address) panelAt(address).catch(() => {});
  }

  navigation.addEventListener("navigate", takeOver);
  for (const type of ["pointerover", "touchstart", "focusin"])
    addEventListener(type, askAhead, { passive: true });
}

export function startTabs() {
  const tabs = document.querySelector(TABS);
  const panel = document.querySelector(PANEL);
  if (tabs && panel && "navigation" in window) followTabs(tabs, panel);
}
