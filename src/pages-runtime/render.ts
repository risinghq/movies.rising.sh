import { createSSRApp, h, reactive, type Component, type VNode } from "vue";
import { renderToString } from "vue/server-renderer";
import { createSsrRouter, idleNavigationState } from "void/pages-client";
import {
  renderBodyAttrs,
  renderHeadToString,
  renderHtmlAttrs,
  type HeadConfig,
} from "void/pages-head";
import { ISLAND_IDS } from "./Island";

/** What Void's router knows of the request. Only the fields this file reads. */
export type PageRequest = {
  props: Record<string, unknown>;
  shared?: Record<string, unknown>;
  params?: Record<string, string>;
  query?: Record<string, unknown>;
  url?: string;
  head?: HeadConfig;
};

export type AssetTags = { css: string; preloads: string; body: string };

type PageDocument = {
  page: Component;
  /** From the outermost in. */
  layouts: readonly Component[];
  request: PageRequest;
  requestUrl?: string;
  assets: AssetTags;
};

// A link the pointer rests on is opened ahead, unseen, so the press only shows it.
// Import pages are left out: opening one can move an import forward.
const OPEN_AHEAD = JSON.stringify({
  prerender: [
    {
      where: {
        and: [
          { href_matches: "/*" },
          { not: { href_matches: "/api/*" } },
          { not: { href_matches: "/import*" } },
          { not: { selector_matches: "[download], [target]" } },
        ],
      },
      eagerness: "moderate",
    },
  ],
});

const insideLayouts = (page: VNode, layouts: readonly Component[]) =>
  layouts.reduceRight<VNode>((inner, layout) => h(layout, null, { default: () => inner }), page);

function pageApp({ page, layouts, request, requestUrl }: PageDocument) {
  const { props, shared, params = {}, query, url = "/" } = request;
  const app = createSSRApp({ render: () => insideLayouts(h(page, props), layouts) });

  app.provide("__void_shared", reactive(shared ?? {}));
  app.provide("__void_params", reactive(params));
  app.provide("__void_router", createSsrRouter(url, params, requestUrl, query));
  app.provide("__void_navigation", idleNavigationState());

  let islands = 0;
  app.provide(ISLAND_IDS, () => `i${islands++}`);
  return app;
}

/** The whole HTML of a page. No page data goes with it: each island holds its own. */
export async function renderDocument(document: PageDocument) {
  const { request, assets } = document;
  const { head } = request;

  const app = pageApp(document);
  let failure: { error: unknown } | undefined;
  app.config.errorHandler = (error) => {
    failure ??= { error };
  };
  const markup = await renderToString(app);
  // Void then answers with the nearest `_error.vue`.
  if (failure) throw failure.error;

  return `<!doctype html>
<html${head ? renderHtmlAttrs(head) : ""}>
<head>${head ? renderHeadToString(head) : ""}${assets.css}${assets.preloads}</head>
<body${head ? renderBodyAttrs(head) : ""}>
<div id="app">${markup}</div>
<script type="speculationrules">${OPEN_AHEAD}</script>
${assets.body}
</body>
</html>`;
}
