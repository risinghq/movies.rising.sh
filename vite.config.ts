import { fileURLToPath } from "node:url";
import { ui } from "@risinghq/ui/vite";
import { voidVue } from "@void/vue/plugin";
import { defineConfig, lazyPlugins } from "vite-plus";
import { voidPlugin } from "void";
import UnoCSS from "unocss/vite";
import { vaporPages } from "./vapor-pages";

// Names what a build keeps in the edge cache, which a deploy does not empty.
const buildId = process.env.GITHUB_SHA ?? Date.now().toString(36);

export default defineConfig({
  define: { "import.meta.env.BUILD_ID": JSON.stringify(buildId) },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Vitest 5 cannot attach a second server to Void's worker and page plugins.
      // Unit tests do not load route modules, so they need the schema alias and a
      // real D1 behind `void/db`.
      ...(process.env.VITEST
        ? {
            "@schema": fileURLToPath(new URL("./db/schema.ts", import.meta.url)),
            "void/db": fileURLToPath(new URL("./src/test/d1.ts", import.meta.url)),
          }
        : {}),
    },
  },
  fmt: {
    ignorePatterns: [],
    overrides: [
      {
        files: ["**/*.md", "**/*.yml", "**/*.json", "**/*.jsonc"],
        options: { printWidth: 80, proseWrap: "always" },
      },
    ],
  },
  plugins: lazyPlugins(() =>
    process.env.VITEST
      ? []
      : [
          voidPlugin(),
          UnoCSS(),
          ...voidVue({
            // `vapor-pages.ts` makes the same ids.
            vue: { features: { vapor: true, componentIdGenerator: "filepath" } },
          }),
          vaporPages(),
          ui({ content: ["pages/**/*.vue", "src/**/*.{vue,ts}"] }),
        ],
  ),
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: {
            // Void writes one asset rule per JS file, and Cloudflare takes 100
            // rules of 100 characters. Modules the same pages share travel
            // together, a group under the threshold joins another, and the
            // file drops the page names Rolldown gives a group.
            chunkFileNames: ({ name }) =>
              name.startsWith("shared~") ? "assets/shared-[hash].js" : "assets/[name]-[hash].js",
            codeSplitting: {
              groups: [
                {
                  name: "shared",
                  minShareCount: 2,
                  entriesAware: true,
                  entriesAwareMergeThreshold: 3000,
                },
              ],
            },
          },
        },
      },
    },
  },
  staged: {
    "*": "vp check --fix",
  },
  lint: {
    options: {
      typeAware: true,
      typeCheck: true,
    },
    plugins: ["unicorn", "typescript", "oxc", "vue", "vitest"],
    jsPlugins: ["@e18e/eslint-plugin", "eslint-plugin-regexp"],
    rules: {
      "no-console": "warn",
      "typescript/consistent-type-imports": "error",
      "regexp/no-invalid-regexp": "error",
      "regexp/no-useless-escape": "warn",
    },
    overrides: [
      {
        files: ["routes/**/*", "db/**/*", "src/**/*"],
        rules: {
          "no-console": "off",
        },
      },
    ],
    ignorePatterns: [
      "scripts/**",
      ".output/**",
      ".data/**",
      ".void/**",
      ".cache/**",
      "dist/**",
      "node_modules/**",
    ],
  },
});
