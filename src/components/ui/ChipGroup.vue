<script setup lang="ts" generic="T extends string">
import StatusMark from "@/components/media/StatusMark.vue";
import type { LibraryStatus } from "@/shared/library-status";

// One filter choice. An option with an href is a link to another page state
// (aria-current); without one it toggles local state (aria-pressed). An option
// with an icon shows only the icon and uses the label as its name.
export type ChipOption<V extends string = string> = {
  value: V;
  label: string;
  count?: number;
  href?: string;
  icon?: string;
  /** The library state the option stands for, shown as its mark before the label. */
  status?: LibraryStatus;
};

defineProps<{
  options: readonly ChipOption<T>[];
  label: string;
}>();

const model = defineModel<T>({ required: true });

const base =
  "chip h-9 sm:h-8 shrink-0 inline-flex items-center gap-1.5 rounded-md text-xs font-mono whitespace-nowrap transition-colors duration-150 focus-ring";

function chipAttrs(opt: ChipOption<T>) {
  const active = model.value === opt.value;
  const shape = opt.icon ? "w-9 sm:w-8 justify-center" : "px-2.5";
  const tone = active ? "bg-bg-muted text-fg" : "text-fg-muted hover:(text-fg bg-fg/4)";
  const state = opt.href
    ? { href: opt.href, "aria-current": active ? "page" : undefined }
    : { type: "button", "aria-pressed": active };
  return { ...state, class: [base, tone, shape], "aria-label": opt.icon ? opt.label : undefined };
}

function select(opt: ChipOption<T>) {
  if (!opt.href) model.value = opt.value;
}
</script>

<template>
  <div class="flex items-center gap-0.5" role="group" :aria-label="label">
    <component
      :is="opt.href ? 'a' : 'button'"
      v-for="opt in options"
      :key="opt.value"
      v-bind="chipAttrs(opt)"
      @click="select(opt)"
    >
      <span v-if="opt.icon" :class="opt.icon" class="size-4" aria-hidden="true" />
      <template v-else>
        <StatusMark v-if="opt.status" :status="opt.status" captioned />
        {{ opt.label }}
      </template>
      <span v-if="opt.count !== undefined" class="text-fg-subtle tabular-nums">{{
        opt.count
      }}</span>
    </component>
  </div>
</template>
