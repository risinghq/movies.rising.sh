import {
  createSSRApp,
  createStaticVNode,
  defineComponent,
  inject,
  type Component,
  type InjectionKey,
} from "vue";
import { renderToString } from "vue/server-renderer";
import type { Wake } from "./wake";

/** Gives each island of a document its own prefix for the ids Vue makes. */
export const ISLAND_IDS: InjectionKey<() => string> = Symbol("island-ids");

/** For a value inside `'`: JSON is full of `"`, which stay as they are. */
const quoted = (text: string) => text.replaceAll("&", "&amp;").replaceAll("'", "&#39;");

/**
 * A component that the browser runs. Everything around it is plain HTML.
 *
 * `of` is a component of `src/islands`, and every other attribute is a prop for
 * it. Props travel in the HTML as JSON, so they hold data only: no listeners and
 * no slots. An island cannot hold another; import that component instead.
 */
export const Island = defineComponent({
  inheritAttrs: false,
  props: ["of", "wake"],

  async setup({ of: component, wake = "touch" }: { of: Component; wake?: Wake }, { attrs }) {
    const { __name: name } = component as { __name?: string };
    const nextId = inject(ISLAND_IDS);
    if (!nextId || !name) throw new Error("An island needs a page around it and a name.");

    const id = nextId();
    const app = createSSRApp(component, attrs);
    app.config.idPrefix = id;

    const markup = await renderToString(app);
    const props = quoted(JSON.stringify(attrs));
    const html = `<x-island name="${name}" wake="${wake}" ids="${id}" props='${props}'>${markup}</x-island>`;
    return () => createStaticVNode(html, 1);
  },
});
