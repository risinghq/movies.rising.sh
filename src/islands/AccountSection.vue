<script setup lang="ts">
import { computed, ref } from "vue";
import { auth } from "@/auth-client";
import PanelSection from "@/components/ui/PanelSection.vue";
import TextField from "@/components/ui/TextField.vue";
import { useSaveAction } from "@/composables/useSaveAction";
import { isValidUsername, USERNAME_HINT, USERNAME_RULES } from "@/shared/types/identity";
import SettingsForm from "@/components/settings/SettingsForm.vue";
import SettingsRow from "@/components/settings/SettingsRow.vue";

const PASSWORD_MIN = 8;

const props = defineProps<{
  username: string | null;
  displayName: string;
  email: string;
}>();

const name = ref(props.displayName);
const savedName = ref(props.displayName);
const nameSave = useSaveAction();
const canSaveName = computed(() => name.value.trim() !== "" && name.value !== savedName.value);

async function saveName() {
  const next = name.value;
  if (await nameSave.run(() => auth.updateUser({ name: next }))) savedName.value = next;
}

const username = ref(props.username ?? "");
const savedUsername = ref(props.username ?? "");
const usernameSave = useSaveAction();
// The server stores it in lower case, so that is the value to check and compare.
const handle = computed(() => username.value.toLowerCase());
const usernameProblem = computed(() =>
  handle.value === "" || isValidUsername(handle.value) ? "" : USERNAME_HINT,
);
const canSaveUsername = computed(
  () => isValidUsername(handle.value) && handle.value !== savedUsername.value,
);

async function saveUsername() {
  const next = handle.value;
  if (await usernameSave.run(() => auth.updateUser({ username: next }))) savedUsername.value = next;
}

const currentPassword = ref("");
const newPassword = ref("");
const passwordSave = useSaveAction();
const canSavePassword = computed(
  () => currentPassword.value !== "" && newPassword.value.length >= PASSWORD_MIN,
);

async function savePassword() {
  const isSaved = await passwordSave.run(() =>
    auth.changePassword({
      currentPassword: currentPassword.value,
      newPassword: newPassword.value,
      revokeOtherSessions: true,
    }),
  );
  if (!isSaved) return;

  currentPassword.value = "";
  newPassword.value = "";
}
</script>

<template>
  <PanelSection title="account">
    <SettingsForm :save="nameSave" :can-save="canSaveName" @submit="saveName">
      <TextField
        id="display-name"
        v-model="name"
        label="display name"
        type="text"
        autocomplete="name"
      />
    </SettingsForm>

    <SettingsForm
      :save="usernameSave"
      :can-save="canSaveUsername"
      :problem="usernameProblem"
      @submit="saveUsername"
    >
      <TextField
        id="username"
        v-model="username"
        label="username"
        type="text"
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        :maxlength="USERNAME_RULES.max"
        :aria-invalid="usernameProblem !== ''"
        class="lowercase"
      >
        <template #prefix>/u/</template>
      </TextField>
    </SettingsForm>

    <!-- Read-only: a new email needs a verification flow that does not exist yet. -->
    <SettingsRow title="email">
      <span class="min-w-0 text-sm text-fg-muted [overflow-wrap:anywhere]">{{ email }}</span>
    </SettingsRow>
  </PanelSection>

  <PanelSection title="password">
    <SettingsForm :save="passwordSave" :can-save="canSavePassword" @submit="savePassword">
      <TextField
        id="current-password"
        v-model="currentPassword"
        label="current password"
        type="password"
        autocomplete="current-password"
      />
      <TextField
        id="new-password"
        v-model="newPassword"
        :label="`new password, at least ${PASSWORD_MIN} characters`"
        type="password"
        autocomplete="new-password"
      />
    </SettingsForm>
  </PanelSection>
</template>
