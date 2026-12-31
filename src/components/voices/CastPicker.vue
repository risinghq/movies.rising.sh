<script setup lang="ts">
import { computed, ref } from "vue";
import type { CastMember } from "@/domain/voices/people";
import PersonFace from "./PersonFace.vue";

/** Who says a line. A digit chooses the person it stands beside. */
const props = defineProps<{ cast: readonly CastMember[]; text: string }>();
/** Null when the listener cannot tell. */
const emit = defineEmits<{ choose: [speaker: string | null] }>();

const group = ref<HTMLElement | null>(null);

const choices = computed(() => [
  ...props.cast.map((person) => ({
    slug: person.slug,
    name: person.name,
    label: person.name.split(" ")[0],
    person,
  })),
  { slug: null, name: "can't tell", label: "can't tell", person: null },
]);

function chooseByDigit(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const choice = /^[1-9]$/.test(event.key) && choices.value[Number(event.key) - 1];
  if (choice) emit("choose", choice.slug);
}

defineExpose({
  focus() {
    group.value?.querySelector("button")?.focus({ preventScroll: true });
    group.value?.scrollIntoView({ block: "center" });
  },
});
</script>

<template>
  <div
    ref="group"
    role="group"
    :aria-label="`who says “${text}”`"
    class="cast"
    @keydown="chooseByDigit"
  >
    <button
      v-for="(choice, index) in choices"
      :key="choice.name"
      type="button"
      class="choice focus-ring"
      :aria-label="choice.name"
      :title="choice.name"
      @click="emit('choose', choice.slug)"
    >
      <PersonFace v-if="choice.person" :person="choice.person" :size="28" />
      {{ choice.label }}
      <kbd v-if="index < 9" aria-hidden="true">{{ index + 1 }}</kbd>
    </button>
  </div>
</template>

<style scoped>
.cast {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.choice {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-block-size: 2.75rem;
  padding-inline: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  background: var(--bg-elevated);
  color: var(--fg);
  font-size: 0.8125rem;
  transition: background-color 150ms ease-out;
}

.choice:not(:has(img, span)) {
  padding-inline-start: 0.75rem;
}

kbd {
  color: var(--fg-subtle);
  font-size: 0.6875rem;
}

@media (hover: hover) and (pointer: fine) {
  .choice:hover {
    background: var(--bg-muted);
  }
}

@media (hover: none) {
  kbd {
    display: none;
  }
}
</style>
