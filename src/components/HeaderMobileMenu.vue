<script setup lang="ts">
import { computed, nextTick, onUnmounted, useTemplateRef, watch } from "vue";
import { Link, useRouter } from "@void/vue";
import { auth } from "void/client";
import ClientTeleport from "@/components/ui/ClientTeleport.vue";

const isOpen = defineModel<boolean>("open", { default: false });
const props = defineProps<{
  user: { id: string; name: string; email: string; username?: string | null } | null;
}>();

const emit = defineEmits<{
  openPalette: [];
}>();

const router = useRouter();
const closeButton = useTemplateRef("closeButton");

const row =
  "flex w-full items-center gap-3 rounded-md px-3 py-3 text-start text-sm text-fg transition-colors hover:bg-bg-subtle focus-ring";

const pages = [
  { label: "home", href: "/", icon: "i-lucide:home" },
  { label: "explore", href: "/explore", icon: "i-lucide:compass" },
];

const accountPages = computed(() => {
  if (!props.user) return [{ label: "sign in", href: "/login", icon: "i-lucide:log-in" }];

  const { name, username } = props.user;
  const profile = username ? [{ label: name, href: `/u/${username}`, icon: "i-lucide:user" }] : [];
  return [...profile, { label: "settings", href: "/settings", icon: "i-lucide:settings" }];
});

function closeMenu() {
  isOpen.value = false;
}

function openPalette() {
  closeMenu();
  emit("openPalette");
}

async function signOut() {
  await auth.signOut();
  closeMenu();
  await router.visit("/login");
}

watch(isOpen, async (open) => {
  document.documentElement.style.overflow = open ? "hidden" : "";
  if (!open) return;

  // Escape reaches the menu only while focus is inside it.
  await nextTick();
  closeButton.value?.focus();
});

onUnmounted(() => {
  document.documentElement.style.overflow = "";
});
</script>

<template>
  <ClientTeleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200"
      leave-active-class="transition-opacity duration-150"
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        class="fixed inset-0 z-[60] sm:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="menu"
        @keydown.escape="closeMenu"
      >
        <button
          type="button"
          tabindex="-1"
          class="absolute inset-0 cursor-default bg-black/60"
          aria-label="close menu"
          @click="closeMenu"
        />

        <nav
          class="absolute inset-ie-0 top-0 bottom-0 flex w-72 flex-col overflow-y-auto overscroll-contain border-is border-border bg-bg font-mono shadow-xl"
          aria-label="mobile navigation"
        >
          <div class="flex items-center justify-between border-b border-border py-2 pl-5 pr-2">
            <span class="text-sm text-fg-muted">menu</span>
            <button
              ref="closeButton"
              type="button"
              class="inline-flex size-11 items-center justify-center rounded quiet-link"
              aria-label="close menu"
              @click="closeMenu"
            >
              <span class="i-lucide:x size-5" aria-hidden="true" />
            </button>
          </div>

          <div class="flex flex-col p-2">
            <Link
              v-for="page in pages"
              :key="page.href"
              :href="page.href"
              :class="row"
              @click="closeMenu"
            >
              <span :class="page.icon" class="size-4 text-fg-muted" aria-hidden="true" />
              {{ page.label }}
            </Link>
            <button type="button" :class="row" @click="openPalette">
              <span class="i-lucide:command size-4 text-fg-muted" aria-hidden="true" />
              quick actions
            </button>
          </div>

          <div class="mx-2 flex flex-col border-t border-border py-2">
            <Link
              v-for="page in accountPages"
              :key="page.href"
              :href="page.href"
              :class="row"
              @click="closeMenu"
            >
              <span :class="page.icon" class="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
              <span class="min-w-0 truncate">{{ page.label }}</span>
            </Link>
            <button v-if="props.user" type="button" :class="row" @click="signOut">
              <span class="i-lucide:log-out size-4 text-fg-muted" aria-hidden="true" />
              sign out
            </button>
          </div>
        </nav>
      </div>
    </Transition>
  </ClientTeleport>
</template>
