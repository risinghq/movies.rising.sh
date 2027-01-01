import { defineConfig } from "void/config";
import { SITE_DESCRIPTION, SITE_NAME } from "./src/shared/head";
import { MAC_BOOT_SCRIPT } from "./src/shared/mod-key";
import { THEME_BOOT_SCRIPT } from "./src/shared/theme";

export default defineConfig({
  // Pages build full titles with pageHead(), so there is no titleTemplate; the
  // title here covers pages without a head export.
  head: {
    title: "track what you watch",
    htmlAttrs: { lang: "en" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#171717" },
      { name: "description", content: SITE_DESCRIPTION },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "track what you watch" },
      { property: "og:description", content: SITE_DESCRIPTION },
      { property: "og:image", content: "/og.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "/og.png" },
    ],
    // favicon.ico stays for browsers without SVG favicons; it is listed first so
    // browsers that support both pick the SVG, which follows the OS theme.
    link: [
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
    script: [{ innerHTML: THEME_BOOT_SCRIPT }, { innerHTML: MAC_BOOT_SCRIPT }],
  },
  auth: {
    providers: ["email"],
  },
  inference: {
    appType: "void",
    // What a deploy runs. The plain build leaves the live site alone.
    build: "bun run build:release",
    bindings: {
      db: true,
      kv: false,
      storage: true,
      ai: false,
    },
  },
  worker: {
    compatibility_date: "2026-02-24",
    compatibility_flags: ["nodejs_compat", "nodejs_als"],
  },
  cloudflare: {
    name: "movies",
    routes: [{ pattern: "movies.rising.sh", custom_domain: true }],
    // The custom domain is the only public address. Void refuses to republish
    // a Worker whose workers.dev and preview URL state the config leaves out.
    workers_dev: false,
    preview_urls: false,
    observability: { enabled: true, redact_query_string: true, issues: { enabled: true } },
    // Voice clips and hosts' faces, which scripts/upload-voice-files.ts puts there.
    r2_buckets: [{ binding: "STORAGE", bucket_name: "movies-files" }],
    // rising.sh is onboarded for Email Sending on the account. Leaving
    // `email.from` unset keeps Void's setup out of the deploy, which needs a
    // token scope the CI token lacks; the sender is passed per send instead.
    send_email: [{ name: "SEND_EMAIL" }],
    // D1 lives in ENAM; a page makes several sequential queries, so running the
    // Worker near the database beats running it near a distant visitor. Smart
    // placement never moved it: it needs steady traffic from many locations.
    placement: { mode: "targeted", region: "aws:us-east-1" },
    // Answers near the visitor, before the Worker. `src/shared/edge-policy.ts`
    // decides what it may keep.
    cache: { enabled: true },
  },
});
