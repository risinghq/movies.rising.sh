<script setup lang="ts">
import type { Props } from "./index.server";
import AccountSection from "@/islands/AccountSection.vue";
import PasskeysSection from "@/islands/PasskeysSection.vue";
import SettingsShell from "@/components/settings/SettingsShell.vue";
import { Island } from "@/pages-runtime/Island";

const props = defineProps<Props>();
</script>

<template>
  <SettingsShell page="account">
    <Island :of="AccountSection" wake="load" v-bind="props.account" />
    <Island :of="PasskeysSection" wake="load" />
    <p v-if="props.isAdmin" class="text-xs font-mono text-fg-subtle">role: admin</p>
  </SettingsShell>
</template>
