<script setup lang="ts">
import { computed, ref } from "vue";
import { auth } from "@/auth-client";
import ChipGroup from "@/components/ui/ChipGroup.vue";
import PanelSection from "@/components/ui/PanelSection.vue";
import { useSaveAction } from "@/composables/useSaveAction";
import { useSavedChoice } from "@/composables/useSavedChoice";
import type { RatingSystem } from "@/domain/rating";
import SettingsForm from "@/components/settings/SettingsForm.vue";
import SettingsRow from "@/components/settings/SettingsRow.vue";

const props = defineProps<{ ratingSystem: RatingSystem; timeZone: string | null }>();

const RATING_OPTIONS: { value: RatingSystem; label: string }[] = [
  { value: "score5", label: "/ 5" },
  { value: "score10", label: "/ 10" },
  { value: "score100", label: "/ 100" },
];

const {
  choice: ratingSystem,
  choose: chooseRatingSystem,
  error: ratingError,
} = useSavedChoice(props.ratingSystem, (choice) => auth.updateUser({ ratingSystem: choice }));

const zones: string[] =
  typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
const timeZone = ref(props.timeZone ?? "");
const savedTimeZone = ref(props.timeZone ?? "");
const timeZoneSave = useSaveAction();
const canSaveTimeZone = computed(
  () => timeZone.value !== "" && timeZone.value !== savedTimeZone.value,
);

async function saveTimeZone() {
  const next = timeZone.value;
  if (await timeZoneSave.run(() => auth.updateUser({ timeZone: next }))) savedTimeZone.value = next;
}

function pickDeviceZone() {
  timeZone.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
}
</script>

<template>
  <PanelSection title="preferences">
    <SettingsRow title="rating system" hint="how scores are shown" :problem="ratingError">
      <ChipGroup
        :model-value="ratingSystem"
        label="rating system"
        :options="RATING_OPTIONS"
        @update:model-value="chooseRatingSystem"
      />
    </SettingsRow>

    <SettingsForm :save="timeZoneSave" :can-save="canSaveTimeZone" @submit="saveTimeZone">
      <div class="flex min-w-0 flex-col gap-1.5">
        <div class="flex items-baseline justify-between gap-4 font-mono text-xs">
          <label class="text-fg-muted" for="time-zone">
            timezone, for your watch days and recap year
          </label>
          <button type="button" class="quiet-link shrink-0" @click="pickDeviceZone">
            use this device's
          </button>
        </div>
        <select id="time-zone" v-model="timeZone" class="field w-full min-w-0">
          <option value="" disabled>select a timezone</option>
          <option v-for="zone in zones" :key="zone" :value="zone">{{ zone }}</option>
        </select>
      </div>
    </SettingsForm>
  </PanelSection>
</template>
