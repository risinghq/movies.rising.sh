<script setup lang="ts">
import type { Props } from "./index.server";
import AccountSection from "@/islands/AccountSection.vue";
import PasskeysSection from "@/islands/PasskeysSection.vue";
import SettingsRow from "@/components/settings/SettingsRow.vue";
import SettingsShell from "@/components/settings/SettingsShell.vue";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import PanelSection from "@/components/ui/PanelSection.vue";
import { Island } from "@/pages-runtime/Island";

const props = defineProps<Props>();
</script>

<template>
  <SettingsShell page="account">
    <Island :of="AccountSection" wake="load" v-bind="props.account" />
    <Island :of="PasskeysSection" wake="load" />
    <PanelSection title="library data">
      <SettingsRow
        title="export the library"
        hint="every play, score, note and favorite in one JSON file"
      >
        <ButtonLink href="/api/user/export" download>
          <span class="i-lucide:download size-4" aria-hidden="true" />
          download
        </ButtonLink>
      </SettingsRow>
    </PanelSection>
    <p v-if="props.isAdmin" class="text-xs font-mono text-fg-subtle">role: admin</p>
  </SettingsShell>
</template>
