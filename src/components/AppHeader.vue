<script setup lang="ts">
import { ref } from "vue";
import { Link } from "@void/vue";
import LogoMark from "@/components/brand/LogoMark.vue";
import HeaderAccountMenu from "@/components/HeaderAccountMenu.vue";
import HeaderMobileMenu from "@/components/HeaderMobileMenu.vue";
import HeaderSearchBox from "@/components/HeaderSearchBox.vue";

const props = defineProps<{
  user: { id: string; name: string; email: string; username?: string | null } | null;
}>();

const emit = defineEmits<{
  openPalette: [];
}>();

const logoRef = ref<InstanceType<typeof LogoMark> | null>(null);
const showMobileMenu = ref(false);
</script>

<template>
  <header class="relative z-50 border-b border-border">
    <div class="absolute inset-0 bg-bg/80 backdrop-blur-md" />
    <nav
      class="relative container min-h-14 z-1 flex items-center gap-2 sm:(grid grid-cols-[auto_1fr_auto_auto] gap-3)"
      aria-label="main navigation"
    >
      <Link
        href="/"
        class="justify-self-start inline-flex items-center gap-2 shrink-0 font-mono text-lg font-medium leading-none tracking-[-0.02em] text-fg rounded focus-ring max-sm:(size-11 justify-center)"
        aria-label="track home"
        @pointerenter="logoRef?.play()"
        @focus="logoRef?.play()"
      >
        <LogoMark ref="logoRef" :size="20" />
        <span class="max-sm:hidden">track</span>
      </Link>

      <Link
        href="/explore"
        class="hidden sm:inline-flex h-8 justify-self-start items-center px-3 rounded-md font-mono text-sm text-fg-muted hover:(text-fg bg-fg/6) transition-colors focus-ring"
      >
        explore
      </Link>

      <!-- Beside the account menu on wide screens; it fills the bar on phones. -->
      <HeaderSearchBox class="flex-1 min-w-0 sm:(col-start-3 w-64)" />

      <div class="hidden sm:flex justify-self-end items-center gap-1">
        <HeaderAccountMenu v-if="props.user" :user="props.user" />
        <Link
          v-else
          href="/login"
          class="h-8 inline-flex items-center px-3 rounded-md font-mono text-sm text-fg hover:bg-fg/6 transition-colors focus-ring"
        >
          sign in
        </Link>
      </div>

      <button
        type="button"
        class="sm:hidden size-11 shrink-0 grid place-items-center rounded-lg text-fg hover:bg-fg/6 focus-ring"
        aria-label="open menu"
        :aria-expanded="showMobileMenu"
        @click="showMobileMenu = !showMobileMenu"
      >
        <span class="i-lucide:menu size-5" aria-hidden="true" />
      </button>
    </nav>

    <HeaderMobileMenu
      v-model:open="showMobileMenu"
      :user="props.user"
      @open-palette="emit('openPalette')"
    />
  </header>
</template>
