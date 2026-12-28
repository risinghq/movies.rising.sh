import {
  defineConfig,
  presetIcons,
  presetTypography,
  presetWind4,
  transformerDirectives,
  transformerVariantGroup,
} from "unocss";

export default defineConfig({
  // The element reset goes in the kit's layer for resets, so it loses to the
  // kit's parts. The utilities stay out of any layer, so a class beats a part.
  outputToCssLayers: {
    cssLayerName: (layer) => (layer === "base" ? "rising-base" : null),
  },
  // Pages render on the server only, so their classes are in no client chunk.
  content: { filesystem: ["pages/**/*.vue", "src/**/*.{vue,ts}"] },
  presets: [
    presetWind4(),
    presetIcons({
      extraProperties: {
        display: "inline-block",
        "forced-color-adjust": "preserve-parent-color",
      },
      warn: true,
      scale: 1.2,
    }),
    presetTypography(),
  ],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  theme: {
    spacing: { DEFAULT: "4px" },
    font: {
      mono: "'Geist Mono Variable', 'IBM Plex Sans Arabic', monospace",
      sans: "'Geist Variable', 'IBM Plex Sans Arabic', system-ui, -apple-system, sans-serif",
    },
    text: {
      "2xs": { fontSize: "0.6875rem" }, // 11px
      "3xs": { fontSize: "0.625rem" }, // 10px
      "4xs": { fontSize: "0.5625rem" }, // 9px
      "5xs": { fontSize: "0.5rem" }, // 8px
    },
    colors: {
      bg: {
        DEFAULT: "var(--bg)",
        subtle: "var(--bg-subtle)",
        muted: "var(--bg-muted)",
        elevated: "var(--bg-elevated)",
      },
      fg: {
        DEFAULT: "var(--fg)",
        muted: "var(--fg-muted)",
        subtle: "var(--fg-subtle)",
      },
      border: {
        DEFAULT: "var(--border)",
        subtle: "var(--border-subtle)",
        hover: "var(--border-hover)",
      },
      accent: "var(--accent)",
      danger: "var(--danger)",
      "logo-tile": "var(--logo-tile)",
      status: {
        planned: "var(--status-planned)",
        watching: "var(--status-watching)",
        completed: "var(--status-completed)",
        paused: "var(--status-paused)",
        dropped: "var(--status-dropped)",
      },
    },
    animation: {
      keyframes: {
        "fade-in": "{from { opacity: 0 } to { opacity: 1 }}",
        "slide-up":
          "{from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: translateY(0) }}",
        "scale-in":
          "{from { opacity: 0; transform: scale(0.95) } to { opacity: 1; transform: scale(1) }}",
      },
      durations: {
        "fade-in": "0.3s",
        "slide-up": "0.4s",
        "scale-in": "0.2s",
      },
      timingFns: {
        "fade-in": "ease-out",
        "slide-up": "cubic-bezier(0.22, 1, 0.36, 1)",
        "scale-in": "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  shortcuts: [
    // `w-full`: the layout wraps pages in a flex column, where auto margins
    // alone shrink a container to its content.
    ["container", "w-full max-w-6xl mx-auto px-4 sm:px-6"],
    ["container-sm", "w-full max-w-5xl mx-auto px-4 sm:px-6"],
    // The <main> of a page: every page starts at the same height.
    ["page-shell", "container flex flex-1 flex-col gap-10 pt-4 pb-10 sm:pt-8 sm:pb-16"],
    ["flex-split", "flex items-center justify-between"],
    ["focus-ring", "outline-none focus-visible:(ring-2 ring-fg/50 ring-offset-2)"],
    // Not `link-*`: UnoCSS reads `-` as a variant separator, so `link-subtle`
    // parses as the :link variant of a missing `subtle` utility and emits nothing.
    ["quiet-link", "text-fg-muted hover:text-fg transition-colors duration-200 focus-ring"],
    [
      "accent-link",
      "rounded font-mono text-xs text-accent hover:underline underline-offset-3 focus-ring",
    ],
    // The box a visitor types or picks in, as tall as the button beside it. An
    // iPhone zooms the page into a field whose text is under 16px.
    [
      "field",
      "h-11 sm:h-9 rounded-md border border-border bg-bg-subtle px-3 font-mono text-base sm:text-sm text-fg outline-none transition-colors duration-150 hover:border-border-hover focus-within:(border-accent ring-1 ring-accent)",
    ],
    // A bordered list of rows, and the box that stands in for it while it is empty.
    // Not `empty-panel`, which UnoCSS reads as the :empty variant.
    [
      "panel",
      "flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-bg-subtle",
    ],
    [
      "panel-empty",
      "rounded-lg border border-dashed border-border px-4 py-6 font-mono text-sm text-fg-subtle",
    ],
  ],
  rules: [["animate-fill-both", { "animation-fill-mode": "both" }]],
});
