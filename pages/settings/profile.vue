<script setup lang="ts">
import type { Props } from "./profile.server";
import ProfileSection from "@/islands/ProfileSection.vue";
import SettingsShell from "@/components/settings/SettingsShell.vue";
import { Island } from "@/pages-runtime/Island";

const props = defineProps<Props>();
</script>

<template>
  <SettingsShell page="profile">
    <Island :of="ProfileSection" wake="load" v-bind="props" />
  </SettingsShell>
</template>
