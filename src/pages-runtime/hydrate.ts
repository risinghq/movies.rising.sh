import { createVaporSSRApp, type VaporComponent } from "vue";
import { ISLAND_PROPS_ID, islandIdPrefix } from "./contract";

let propsOfPage: Record<string, unknown>[] | undefined;

/** The page holds the props of all its islands in one place, in their order. */
function propsOf(index: number) {
  propsOfPage ??= JSON.parse(document.getElementById(ISLAND_PROPS_ID)!.textContent!);
  return propsOfPage![index];
}

/** Runs a component on the HTML the server made of it. */
export function hydrate(island: Element, component: VaporComponent) {
  const index = Number(island.getAttribute("index"));
  const app = createVaporSSRApp(component, propsOf(index));
  app.config.idPrefix = islandIdPrefix(index);
  // The Worker types merge their own `append` into `Element`, so it no longer fits `ParentNode`.
  app.mount(island as Node as HTMLElement & ParentNode);
}
