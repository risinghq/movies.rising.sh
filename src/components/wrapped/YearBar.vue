<script setup lang="ts">
import { computed } from "vue";
import Avatar from "@/components/identity/Avatar.vue";
import type { RecapYear } from "@/domain/recaps";
import type { AvatarColor } from "@/shared/types/identity";

/** Whose year it is, and the other years that person can look back on. */
const props = defineProps<{
  profile: {
    displayName: string;
    username: string;
    avatarEmoji: string | null;
    avatarColor: AvatarColor | null;
  };
  years: RecapYear[];
  year: number;
}>();

const open = computed(() => props.years.filter(({ access }) => access === "open"));
</script>

<template>
  <div class="year-bar">
    <a :href="`/u/${profile.username}`" class="person focus-ring">
      <Avatar
        :emoji="profile.avatarEmoji"
        :color="profile.avatarColor"
        :name="profile.displayName"
        :size="28"
      />
      <span class="name">{{ profile.displayName }}</span>
    </a>
    <nav v-if="open.length > 1" class="years" aria-label="years">
      <a
        v-for="{ year: other } in open"
        :key="other"
        :href="`/u/${profile.username}/${other}`"
        class="year quiet-link"
        :aria-current="other === year ? 'page' : undefined"
      >
        {{ other }}
      </a>
    </nav>
  </div>
</template>

<style scoped>
.year-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 1.5rem;
  font-family: var(--font-mono, monospace);
  font-size: 0.875rem;
}

.person,
.year {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
  border-radius: 0.25rem;
}

.person {
  gap: 0.625rem;
  min-inline-size: 0;
}

.name {
  overflow-wrap: anywhere;
}

.years {
  display: flex;
  flex-wrap: wrap;
  margin-inline: -0.5rem;
}

.year {
  padding-inline: 0.5rem;
}

.year[aria-current] {
  color: var(--fg);
  font-weight: 700;
}

@media (hover: hover) and (pointer: fine) {
  .person:hover .name {
    color: var(--accent);
  }
}
</style>
