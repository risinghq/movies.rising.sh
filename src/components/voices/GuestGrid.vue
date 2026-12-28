<script setup lang="ts">
import type { Speaker } from "@/domain/voices/people";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import ShowAll from "@/components/ui/ShowAll.vue";
import PersonFace from "./PersonFace.vue";

defineProps<{ guests: readonly Speaker[] }>();

// Two rows: 4 faces wide on a phone, 8 on a desk.
const PREVIEW = { phone: 8, desk: 16 };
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
          <PersonFace :person="guest" :size="64" />
          {{ guest.name }}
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

@media (width >= 48rem) {
  .guests {
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 1.5rem 1rem;
  }

  .guests > :nth-child(-n + 16) {
    display: list-item;
  }
}
</style>
