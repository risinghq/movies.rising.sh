import type { Plugin } from "vite-plus";

// Void writes the browser entry and the server renderer of the pages for Vue's
// virtual DOM. This plugin puts our own Vapor page tree in their place, and throws
// when a new version of Void writes them in another way.

type Cut = { from: string; to: string; put: string };

const VIEW_IMPORT = 'import PageTree from "@/pages-runtime/PageTree.vue";\n';

const PROVIDE_CLIENT = `
app.provide("__void_shared", shared);
app.provide("__void_params", params);
app.provide("__void_router", reactiveRouter);
app.provide("__void_navigation", navigation);
followLinks(reactiveRouter);
`;

const CLIENT: Cut[] = [
  {
    from: "import { createApp, createSSRApp, h, ",
    to: "reactive,",
    put: `${VIEW_IMPORT}import { followLinks } from "@/pages-runtime/links";\nimport { createVaporApp, createVaporSSRApp, `,
  },
  { from: 'import { PageErrorBoundary }', to: "\n", put: "" },
  {
    from: "const createVoidApp =",
    to: ";",
    put: 'const createVoidApp = appEl.getAttribute("data-void-ssr") === "false" ? createVaporApp : createVaporSSRApp',
  },
  {
    from: "const app = createVoidApp({",
    to: "\n});",
    put: `const view = {
  get page() {
    patchProps(currentComponent.value, currentProps.value);
    return currentComponent.value;
  },
  get layouts() { return currentLayouts.value; },
  get props() { return currentProps.value; },
  get pageKey() { return currentPageKey.value; },
  get generation() { return boundaryGeneration.value; },
  boundaryAt(depth) {
    void boundaryGeneration.value; // Every visit sets it with the page id, which is a plain variable.
    return pageBoundarySlots(boundaryManifest, currentPageId, components).find((it) => it.depth === depth);
  },
  onFailure: () => router.flush(routeUrl.value),
};
const app = createVoidApp(PageTree, { view, depth: 0 });${PROVIDE_CLIENT}`,
  },
];

const SERVER: Cut[] = [
  {
    from: "import { createSSRApp, h, reactive, provide }",
    to: ' from "vue";',
    put: `${VIEW_IMPORT}import { pageBoundarySlots } from "void/pages-client";\nimport { createSSRApp, reactive }`,
  },
  {
    from: "const app = createSSRApp({",
    to: "\n  });",
    put: `patchProps(PageComponent, pageObj.props);
  const app = createSSRApp(PageTree, {
    depth: 0,
    view: {
      page: PageComponent,
      layouts: layoutComponents,
      props: pageObj.props,
      pageKey: 0,
      generation: 0,
      boundaryAt: (depth) => pageBoundarySlots(boundaryManifest, pageObj.component, components).find((it) => it.depth === depth),
      onFailure() {},
    },
  });
  app.provide("__void_shared", reactive(pageObj.shared || {}));
  app.provide("__void_params", reactive(pageObj.params || {}));
  app.provide("__void_router", createSsrRouter(pageObj.url || "/", pageObj.params || {}, requestUrl, pageObj.query));
  app.provide("__void_navigation", idleNavigationState());`,
  },
];

const KEEPS_END = new Set(["reactive,", ' from "vue";', ";"]);

function cut(code: string, { from, to, put }: Cut) {
  const start = code.indexOf(from);
  const end = code.indexOf(to, start + from.length);
  if (start < 0 || end < 0) throw new Error(`vapor-pages: Void's page code has no "${from}"`);

  return code.slice(0, start) + put + code.slice(KEEPS_END.has(to) ? end : end + to.length);
}

export function vaporPages(): Plugin {
  return {
    name: "vapor-pages",
    transform: {
      filter: { id: /^\0virtual:void-pages-(renderer|client)$/ },
      handler: (code, id) => (id.endsWith("client") ? CLIENT : SERVER).reduce(cut, code),
    },
  };
}
