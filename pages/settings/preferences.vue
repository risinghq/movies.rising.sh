<script setup lang="ts">
import type { Props } from "./preferences.server";
import AppearanceSection from "@/islands/AppearanceSection.vue";
import PreferencesSection from "@/islands/PreferencesSection.vue";
import SettingsShell from "@/components/settings/SettingsShell.vue";
import { Island } from "@/pages-runtime/Island";

const props = defineProps<Props>();
</script>

<template>
  <SettingsShell page="preferences">
    <Island :of="PreferencesSection" wake="load" v-bind="props" />
    <Island :of="AppearanceSection" wake="load" />
  </SettingsShell>
</template>
