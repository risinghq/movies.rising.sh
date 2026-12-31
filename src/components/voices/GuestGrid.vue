<script setup lang="ts">
import type { Guest } from "@/domain/voices/people";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import ShowAll from "@/components/ui/ShowAll.vue";
import PersonFace from "./PersonFace.vue";

defineProps<{ guests: readonly Guest[] }>();

// Three rows of 3 on a phone, two rows of 6 on a desk.
const PREVIEW = { phone: 9, desk: 12 };
</script>

<template>
  <section class="flex flex-col gap-4" data-folded>
    <SectionTitle>guests · {{ guests.length }}</SectionTitle>

    <ul class="guests">
      <li
        v-for="(guest, index) in guests"
        :key="guest.href"
        :data-rest="index < PREVIEW.phone ? null : ''"
      >
        <a :href="guest.href" class="guest quiet-link rounded">
          <PersonFace :person="guest" :size="72" />
          <span class="name">{{ guest.name }}</span>
          <span class="known-for">{{ guest.knownFor }}</span>
        </a>
      </li>
    </ul>

    <ShowAll
      v-if="guests.length > PREVIEW.phone"
      :count="guests.length"
      :class="{ 'md:hidden': guests.length <= PREVIEW.desk }"
    />
  </section>
</template>

<style scoped>
.guests {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem 0.75rem;
}

.guest {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  line-height: 1.35;
  text-align: center;
  text-wrap: balance;
}

.name {
  margin-block-start: 0.25rem;
  font-size: 0.8125rem;
}

.known-for {
  color: var(--fg-subtle);
  font-size: 0.75rem;
}

@media (width >= 48rem) {
  .guests {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 2rem 1rem;
  }

  .guests > :nth-child(-n + 12) {
    display: list-item;
  }
}
</style>
