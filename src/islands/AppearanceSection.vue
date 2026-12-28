<script setup lang="ts">
import ChipGroup from "@/components/ui/ChipGroup.vue";
import PanelSection from "@/components/ui/PanelSection.vue";
import { useColorTheme } from "@/composables/useColorTheme";
import { THEME_PREFERENCES, type ThemePreference } from "@/shared/theme";
import SettingsRow from "@/components/settings/SettingsRow.vue";

const props = defineProps<{ theme: ThemePreference }>();

const preference = useColorTheme(props.theme);

const options = THEME_PREFERENCES.map((value) => ({ value, label: value }));
</script>

<template>
  <PanelSection title="appearance">
    <SettingsRow title="color theme" hint="system follows your device">
      <ChipGroup v-model="preference" label="color theme" :options="options" />
    </SettingsRow>
  </PanelSection>
</template>
