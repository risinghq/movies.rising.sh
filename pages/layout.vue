<script setup lang="ts">
import { computed, defineVaporAsyncComponent, hydrateOnIdle, onMounted, onUnmounted, ref } from "vue";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@/styles/kit.css";
import "@/styles/theme.css";
import "virtual:uno.css";
import "@/styles/base.css";
import "@/styles/app.css";
import { useRouter, useShared } from "@void/vue";
import AppFooter from "@/components/AppFooter.vue";
import AppHeader from "@/components/AppHeader.vue";
import CommandPalette from "@/components/CommandPalette.vue";
import NavProgress from "@/components/ui/NavProgress.vue";
import ScrollToTop from "@/components/ui/ScrollToTop.vue";
import { loadToasts } from "@/composables/notify";
import { provideSearchQuery } from "@/composables/useSearchQuery";

const Toaster = defineVaporAsyncComponent({
  loader: async () => (await loadToasts()).Toaster,
  hydrate: hydrateOnIdle(),
});

const router = useRouter();
// Seeded here because the header renders before the page, on the server too.
provideSearchQuery(router.path === "/search" ? (router.query.get("q") ?? "") : "");
const shared = useShared();
// Void replaces `shared` on every navigation, so the header reads it lazily.
const user = computed(() => shared.user);
const paletteRef = ref<InstanceType<typeof CommandPalette> | null>(null);

function openPalette() {
  paletteRef.value?.open("");
}

function isEditable(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
}

function focusSearch() {
  document.querySelector<HTMLInputElement>("#header-search")?.focus();
}

function onKeydown(e: KeyboardEvent) {
  if (e.isComposing) return;

  if (e.key === "?" && !isEditable(e.target)) {
    e.preventDefault();
    document.documentElement.dataset.kbdHints = "true";
    return;
  }

  if (e.key === "/" && !isEditable(e.target) && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    focusSearch();
  }
}

function onKeyup(e: KeyboardEvent) {
  if (e.key === "?") {
    document.documentElement.dataset.kbdHints = "";
  }
}

onMounted(() => {
  document.addEventListener("keydown", onKeydown);
  document.addEventListener("keyup", onKeyup);
});

onUnmounted(() => {
  document.removeEventListener("keydown", onKeydown);
  document.removeEventListener("keyup", onKeyup);
});
</script>

<template>
  <div class="min-h-screen flex flex-col bg-bg text-fg">
    <NavProgress />
    <a class="skip-link" href="#main-content">skip to content</a>

    <AppHeader :user="user" @open-palette="openPalette" />

    <div id="main-content" class="flex-1 flex flex-col" tabindex="-1">
      <slot />
    </div>

    <CommandPalette ref="paletteRef" :user="user" />
    <AppFooter />
    <ScrollToTop />
    <Toaster />
  </div>
</template>
