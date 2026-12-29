import { ISLAND_PROPS_ID } from "./contract";

type Props = Record<string, unknown>;

let propsOfPage: Props[] | undefined;

/** The props of islands that came with another document than the one on screen. */
const broughtProps = new WeakMap<Element, Props>();

const indexOf = (island: Element) => Number(island.getAttribute("index"));

/** A document holds the props of all its islands in one place, in their order. */
const readProps = (page: Document): Props[] =>
  JSON.parse(page.getElementById(ISLAND_PROPS_ID)!.textContent!);

export function propsOf(island: Element): Props {
  const brought = broughtProps.get(island);
  if (brought) return brought;

  propsOfPage ??= readProps(document);
  return propsOfPage[indexOf(island)];
}

/** Keeps the props of a part that moves out of its document into the one on screen. */
export function bringProps(part: Element, page: Document) {
  const islands = [...part.querySelectorAll("x-island")];
  if (islands.length === 0) return;

  const props = readProps(page);
  for (const island of islands) broughtProps.set(island, props[indexOf(island)]);
}
