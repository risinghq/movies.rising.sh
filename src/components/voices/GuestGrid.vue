<script setup lang="ts">
import { computed, ref } from "vue";
import { Link } from "@void/vue";
import type { Speaker } from "@/domain/voices/people";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import PersonFace from "./PersonFace.vue";

const props = defineProps<{ guests: readonly Speaker[] }>();

// The first two rows at the widest layout. Narrower ones hide what does not fit.
const PREVIEW = 16;

const isExpanded = ref(false);
const visible = computed(() => (isExpanded.value ? props.guests : props.guests.slice(0, PREVIEW)));
</script>

<template>
  <section class="flex flex-col gap-4">
    <SectionTitle>guests · {{ guests.length }}</SectionTitle>

    <ul class="guests" :class="{ 'two-rows': !isExpanded }">
      <li v-for="guest in visible" :key="guest.href">
        <Link :href="guest.href" class="guest quiet-link rounded">
          <PersonFace :person="guest" :size="64" />
          {{ guest.name }}
        </Link>
      </li>
    </ul>

    <button
      v-if="!isExpanded && guests.length > PREVIEW"
      type="button"
      class="min-h-11 self-start text-xs text-fg-muted transition-colors hover:text-accent sm:min-h-6"
      @click="isExpanded = true"
    >
      show all {{ guests.length }}
    </button>
  </section>
</template>

<style scoped>
.guests {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem 0.5rem;
}

.guest {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  line-height: 1.35;
  text-align: center;
  text-wrap: balance;
}

.two-rows > :nth-child(n + 9) {
  display: none;
}

@media (width >= 48rem) {
  .guests {
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 1.5rem 1rem;
  }

  .two-rows > :nth-child(n + 9) {
    display: list-item;
  }
}
</style>
