import {
  defineConfig,
  presetIcons,
  presetTypography,
  presetWind4,
  transformerDirectives,
  transformerVariantGroup,
} from "unocss";

const BUTTON =
  "inline-flex h-11 sm:h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border no-underline transition-colors duration-150 disabled:opacity-60 focus-ring";

export default defineConfig({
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
      accent: {
        DEFAULT: "var(--accent)",
        fallback: "var(--accent-muted)",
      },
      danger: "var(--danger)",
      "logo-tile": "var(--logo-tile)",
      syntax: {
        fn: "var(--syntax-fn)",
        str: "var(--syntax-str)",
        kw: "var(--syntax-kw)",
        comment: "var(--syntax-comment)",
      },
      badge: {
        orange: "var(--badge-orange)",
        yellow: "var(--badge-yellow)",
        green: "var(--badge-green)",
        cyan: "var(--badge-cyan)",
        blue: "var(--badge-blue)",
        indigo: "var(--badge-indigo)",
        purple: "var(--badge-purple)",
        pink: "var(--badge-pink)",
      },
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
    // Every button and button-like link: one height, 44px on a phone. A screen
    // has at most one `btn-primary`.
    [
      "btn",
      `${BUTTON} border-border px-3.5 font-mono text-[0.8125rem] text-fg hover:border-border-hover`,
    ],
    [
      "btn-primary",
      `${BUTTON} border-transparent bg-fg px-3.5 font-mono text-[0.8125rem] font-semibold text-bg hover:bg-fg/90`,
    ],
    ["btn-icon", `${BUTTON} w-11 border-border text-fg hover:border-border-hover sm:w-9`],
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
    ["badge-orange", "bg-badge-orange/10 text-badge-orange"],
    ["badge-yellow", "bg-badge-yellow/10 text-badge-yellow"],
    ["badge-green", "bg-badge-green/10 text-badge-green"],
    ["badge-cyan", "bg-badge-cyan/10 text-badge-cyan"],
    ["badge-blue", "bg-badge-blue/10 text-badge-blue"],
    ["badge-indigo", "bg-badge-indigo/10 text-badge-indigo"],
    ["badge-purple", "bg-badge-purple/10 text-badge-purple"],
    ["badge-pink", "bg-badge-pink/10 text-badge-pink"],
    ["badge-subtle", "bg-bg-subtle text-fg-subtle"],
    ["badge-accent", "bg-accent/10 text-accent"],
  ],
  rules: [
    ["animate-fill-both", { "animation-fill-mode": "both" }],
    ["scale-98", { transform: "scale(0.98)" }],
    [
      "text-gradient",
      {
        background: "linear-gradient(to right, #fafafa, #a1a1a1)",
        "-webkit-background-clip": "text",
        "-webkit-text-fill-color": "transparent",
        "background-clip": "text",
      },
    ],
  ],
});
