<script setup lang="ts">
const { user } = defineProps<{
  user: { name: string; username?: string | null } | null;
}>();

const row =
  "flex w-full items-center gap-3 rounded-md px-3 py-3 text-start text-sm text-fg transition-colors hover:bg-bg-subtle focus-ring";

const pages = [
  { label: "home", href: "/", icon: "i-lucide:home" },
  { label: "explore", href: "/explore", icon: "i-lucide:compass" },
];

function accountPages() {
  if (!user) return [{ label: "sign in", href: "/login", icon: "i-lucide:log-in" }];

  const { name, username } = user;
  const profile = username ? [{ label: name, href: `/u/${username}`, icon: "i-lucide:user" }] : [];
  return [...profile, { label: "settings", href: "/settings", icon: "i-lucide:settings" }];
}
</script>

<template>
  <dialog
    id="mobile-menu"
    closedby="any"
    aria-label="menu"
    class="mobile-menu w-72 p-0 border-0 border-is border-border bg-bg font-mono text-fg shadow-xl"
  >
    <nav
      class="flex h-full flex-col overflow-y-auto overscroll-contain"
      aria-label="mobile navigation"
    >
      <div class="flex items-center justify-between border-b border-border py-2 pl-5 pr-2">
        <span class="text-sm text-fg-muted">menu</span>
        <button
          type="button"
          class="inline-flex size-11 items-center justify-center rounded quiet-link"
          aria-label="close menu"
          command="close"
          commandfor="mobile-menu"
        >
          <span class="i-lucide:x size-5" aria-hidden="true" />
        </button>
      </div>

      <div class="flex flex-col p-2">
        <a v-for="page in pages" :key="page.href" :href="page.href" :class="row">
          <span :class="page.icon" class="size-4 text-fg-muted" aria-hidden="true" />
          {{ page.label }}
        </a>
        <button type="button" :class="row" data-press="palette">
          <span class="i-lucide:command size-4 text-fg-muted" aria-hidden="true" />
          quick actions
        </button>
      </div>

      <div class="mx-2 flex flex-col border-t border-border py-2">
        <a v-for="page in accountPages()" :key="page.href" :href="page.href" :class="row">
          <span :class="page.icon" class="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
          <span class="min-w-0 truncate">{{ page.label }}</span>
        </a>
        <button v-if="user" type="button" :class="row" data-press="sign-out">
          <span class="i-lucide:log-out size-4 text-fg-muted" aria-hidden="true" />
          sign out
        </button>
      </div>
    </nav>
  </dialog>
</template>

<style scoped>
.mobile-menu {
  position: fixed;
  inset: 0 0 0 auto;
  height: 100dvh;
  max-height: none;
  margin: 0;
}

.mobile-menu,
.mobile-menu::backdrop {
  opacity: 0;
  transition:
    opacity 150ms,
    overlay 150ms allow-discrete,
    display 150ms allow-discrete;
}

.mobile-menu::backdrop {
  background: rgb(0 0 0 / 0.6);
}

.mobile-menu[open],
.mobile-menu[open]::backdrop {
  opacity: 1;
  transition-duration: 200ms;

  @starting-style {
    opacity: 0;
  }
}
</style>
