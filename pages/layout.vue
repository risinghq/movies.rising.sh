<script setup lang="ts">
import { useShared } from "@void/vue";
import AppFooter from "@/components/AppFooter.vue";
import AppHeader from "@/components/AppHeader.vue";
import NavProgress from "@/components/ui/NavProgress.vue";
import ScrollToTop from "@/components/ui/ScrollToTop.vue";
import CommandPalette from "@/islands/CommandPalette.vue";
import { Island } from "@/pages-runtime/Island";

// The browser runs none of this file. `src/shell` gives its buttons and keys
// their action, and the palette starts when somebody opens it.
const { user } = useShared();
</script>

<template>
  <div class="min-h-screen flex flex-col bg-bg text-fg">
    <NavProgress />
    <a class="skip-link" href="#main-content">skip to content</a>

    <AppHeader :user="user" />

    <div id="main-content" class="flex-1 flex flex-col" tabindex="-1">
      <slot />
    </div>

    <Island :of="CommandPalette" wake="call" :user="user && { username: user.username }" />
    <AppFooter />
    <ScrollToTop />
  </div>
</template>
