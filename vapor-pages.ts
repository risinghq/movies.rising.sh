import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin, Rollup } from "vite-plus";

// Void starts Vue in the browser for the whole page. Here a page is plain HTML with
// islands in it, so this plugin puts `src/pages-runtime` in the place of Void's
// browser entry and of its server renderer. It throws when a new version of Void
// writes the renderer in another way.

const CLIENT = 'import "@/pages-runtime/client";';

const RENDER_PAGE = "export async function renderPage(pageObj, assetTags, requestUrl) {";

const RENDERER = `import { renderDocument } from "@/pages-runtime/render";

const loadComponent = async (id) => (await components[id]()).default;

${RENDER_PAGE}
  const page = await loadComponent(pageObj.component);
  const layouts = await Promise.all((layoutTree[pageObj.component] || []).map(loadComponent));
  patchProps(page, pageObj.props);

  return renderDocument({ page, layouts, request: pageObj, requestUrl, assets: assetTags });
}
`;

function withOurRenderer(code: string) {
  const start = code.indexOf(RENDER_PAGE);
  if (start < 0) throw new Error("vapor-pages: Void's page renderer has no renderPage we know.");

  return code.slice(0, start) + RENDERER;
}

const STYLES_ID = "virtual:component-styles";

const COMPONENTS = ["pages/**/*.vue", "src/**/*.vue"];

/** The id the Vue plugin gives a component when it makes ids from file paths. */
const componentId = (file: string) => createHash("sha256").update(file).digest("hex").slice(0, 8);

/**
 * Imports the style blocks of a component, and nothing else of it. The request is
 * the one the Vue plugin writes, letter for letter, so an island that imports the
 * component does not bring its styles a second time.
 */
function styleImports(root: string, file: string) {
  const blocks = readFileSync(resolve(root, file), "utf8").matchAll(/^<style\b([^>]*)>/gm);
  return [...blocks].map(([, attributes], index) => {
    const scope = attributes.includes("scoped") ? `&scoped=${componentId(file)}` : "";
    const request = `${resolve(root, file)}?vue&type=style&index=${index}${scope}&lang.css`;
    return `import ${JSON.stringify(request)};`;
  });
}

/** Vite drops the scoped styles of a component no script imports, which here is every component that is only HTML. */
function keepStyles({ getModuleInfo }: Rollup.PluginContext) {
  const imported = getModuleInfo(`\0${STYLES_ID}`)?.importedIds ?? [];
  for (const id of imported) delete getModuleInfo(id)?.meta.vite?.cssScopeTo;
}

export function vaporPages(): Plugin {
  let root: string;

  return {
    name: "vapor-pages",
    configResolved(config) {
      ({ root } = config);
    },
    resolveId: {
      filter: { id: /^virtual:component-styles$/ },
      handler: () => `\0${STYLES_ID}`,
    },
    load: {
      filter: { id: /^\0virtual:component-styles$/ },
      handler: () =>
        globSync(COMPONENTS, { cwd: root })
          .toSorted()
          .flatMap((file) => styleImports(root, file))
          .join("\n"),
    },
    buildEnd() {
      keepStyles(this);
    },
    transform: {
      filter: { id: /^\0virtual:void-pages-(renderer|client)$/ },
      handler: (code, id) => (id.endsWith("client") ? CLIENT : withOurRenderer(code)),
    },
  };
}
