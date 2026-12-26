<script setup lang="ts">
import { Link } from "@void/vue";
import PageHeader from "@/components/ui/PageHeader.vue";

type SettingsPage = "account" | "profile" | "preferences";

const props = defineProps<{ page: SettingsPage }>();

const PAGES: { page: SettingsPage | "import"; href: string; icon: string }[] = [
  { page: "account", href: "/settings", icon: "i-lucide:key-round" },
  { page: "profile", href: "/settings/profile", icon: "i-lucide:user" },
  { page: "preferences", href: "/settings/preferences", icon: "i-lucide:sliders-horizontal" },
  { page: "import", href: "/import", icon: "i-lucide:download" },
];

function linkAttrs(page: SettingsPage | "import") {
  const isCurrent = props.page === page;
  return {
    "aria-current": isCurrent ? ("page" as const) : undefined,
    class: isCurrent ? "bg-bg-muted text-fg" : "text-fg-muted hover:(text-fg bg-fg/4)",
  };
}
</script>

<template>
  <main class="page-shell gap-6 sm:gap-10">
    <PageHeader title="settings" />

    <div class="flex flex-col gap-6 sm:(grid grid-cols-[10rem_minmax(0,42rem)] gap-x-10)">
      <nav
        aria-label="settings"
        class="flex flex-wrap gap-0.5 self-start font-mono text-xs sm:(sticky top-20 -ml-2.5 flex-col items-stretch text-sm)"
      >
        <Link
          v-for="link in PAGES"
          :key="link.page"
          :href="link.href"
          v-bind="linkAttrs(link.page)"
          class="flex h-9 items-center gap-2 rounded-md px-2.5 decoration-none transition-colors duration-150 focus-ring"
        >
          <span :class="link.icon" class="hidden size-4 sm:block" aria-hidden="true" />
          {{ link.page }}
        </Link>
      </nav>

      <div class="flex min-w-0 flex-col gap-10">
        <slot />
      </div>
    </div>
  </main>
</template>
