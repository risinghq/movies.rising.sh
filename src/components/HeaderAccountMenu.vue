<script setup lang="ts">
import Avatar from "@/components/identity/Avatar.vue";

const props = defineProps<{
  user: { name: string; username?: string | null };
}>();
</script>

<template>
  <div>
    <button
      type="button"
      class="size-9 grid place-items-center rounded-full hover:bg-fg/6 transition-colors focus-ring"
      aria-label="account menu"
      popovertarget="account-menu"
    >
      <Avatar :emoji="null" :color="null" :name="props.user.name" :size="28" />
    </button>

    <div
      id="account-menu"
      popover
      class="account-menu w-54 p-1 rounded-[10px] border border-border bg-bg-subtle shadow-[0_12px_32px_oklch(0_0_0/0.4)] text-sm text-fg"
    >
      <div class="flex flex-col gap-0.75 px-2.5 pt-2.5 pb-2">
        <span class="truncate">{{ props.user.name }}</span>
        <span v-if="props.user.username" class="font-mono text-xs text-fg-muted truncate">
          @{{ props.user.username }}
        </span>
      </div>
      <div class="h-px bg-border my-1" />
      <a v-if="props.user.username" :href="`/u/${props.user.username}`" class="menu-item">
        profile
      </a>
      <a href="/settings" class="menu-item">settings</a>
      <div class="h-px bg-border my-1" />
      <button type="button" class="menu-item w-full text-left text-fg-muted" data-press="sign-out">
        sign out
      </button>
    </div>
  </div>
</template>

<style scoped>
/* The browser draws it over the page, out of the header, so it finds the edge of
   the header's column on its own. */
.account-menu {
  position: absolute;
  inset: 3.25rem max(1.5rem, 50% - 34.5rem) auto auto;
  margin: 0;
  opacity: 0;
  transform: translateY(0.25rem);
  transition:
    opacity 100ms ease-in,
    transform 100ms ease-in,
    overlay 100ms allow-discrete,
    display 100ms allow-discrete;
}

.account-menu:popover-open {
  opacity: 1;
  transform: none;
  transition-duration: 150ms;
  transition-timing-function: ease-out;

  @starting-style {
    opacity: 0;
    transform: translateY(0.25rem);
  }
}

.menu-item {
  height: 2rem;
  display: flex;
  align-items: center;
  padding: 0 0.625rem;
  border-radius: 0.375rem;
  transition: background-color 150ms;
}

.menu-item:hover,
.menu-item:focus-visible {
  background: color-mix(in oklch, var(--fg) 6%, transparent);
}
</style>
