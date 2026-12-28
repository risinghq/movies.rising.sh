import { createVaporSSRApp, type VaporComponent } from "vue";

/** Runs a component on the HTML the server made of it. */
export function hydrate(island: Element, component: VaporComponent) {
  const app = createVaporSSRApp(component, JSON.parse(island.getAttribute("props")!));
  app.config.idPrefix = island.getAttribute("ids")!;
  // The Worker types merge their own `append` into `Element`, so it no longer fits `ParentNode`.
  app.mount(island as Node as HTMLElement & ParentNode);
}
