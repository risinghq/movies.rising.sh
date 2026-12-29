import { createVaporSSRApp, type VaporComponent } from "vue";
import { islandIdPrefix } from "./contract";
import { propsOf } from "./island-props";

/** Runs a component on the HTML the server made of it. */
export function hydrate(island: Element, component: VaporComponent) {
  const app = createVaporSSRApp(component, propsOf(island));
  const index = Number(island.getAttribute("index"));
  app.config.idPrefix = islandIdPrefix(island.getAttribute("name")!, index);
  // The Worker types merge their own `append` into `Element`, so it no longer fits `ParentNode`.
  app.mount(island as Node as HTMLElement & ParentNode);
  return app;
}
