import {
  createSSRApp,
  createStaticVNode,
  defineComponent,
  inject,
  type Component,
  type InjectionKey,
} from "vue";
import { renderToString } from "vue/server-renderer";
import { islandIdPrefix, type Wake } from "./contract";

/** The props of each island of a document, in the order they render. */
export const ISLAND_PROPS: InjectionKey<Record<string, unknown>[]> = Symbol("island-props");

type IslandOptions = {
  of: Component;
  wake?: Wake;
  /** Islands of one group share what they show, so they start together. */
  group?: string;
};

/**
 * A component that the browser runs. Everything around it is plain HTML.
 *
 * `of` is a component of `src/islands`, and every other attribute is a prop for
 * it. Props travel as JSON at the end of the HTML, behind all there is to see, so
 * they hold data only: no listeners and no slots. An island cannot hold another;
 * import that component instead.
 */
export const Island = defineComponent({
  inheritAttrs: false,
  props: ["of", "wake", "group"],

  async setup({ of: component, wake = "touch", group }: IslandOptions, { attrs }) {
    const { __name: name } = component as { __name?: string };
    const propsOfPage = inject(ISLAND_PROPS);
    if (!propsOfPage || !name) throw new Error("An island needs a page around it and a name.");

    const index = propsOfPage.push(attrs) - 1;
    const app = createSSRApp(component, attrs);
    app.config.idPrefix = islandIdPrefix(name, index);

    const markup = await renderToString(app);
    const joined = group ? ` group="${group}"` : "";
    const html = `<x-island name="${name}" wake="${wake}" index="${index}"${joined}>${markup}</x-island>`;
    return () => createStaticVNode(html, 1);
  },
});
