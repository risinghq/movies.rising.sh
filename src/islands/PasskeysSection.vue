<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import { addPasskey, deletePasskey, listUserPasskeys } from "@/passkey-client";
import ErrorText from "@/components/ui/ErrorText.vue";
import PanelSection from "@/components/ui/PanelSection.vue";
import { useSaveAction } from "@/composables/useSaveAction";
import { dayText } from "@/shared/dates";
import { withPasskeyMessage } from "@/shared/passkey-errors";
import SettingsRow from "@/components/settings/SettingsRow.vue";

type Passkey = { id: string; name?: string | null; createdAt?: Date | string | null };

const passkeys = ref<Passkey[]>([]);
const loadError = ref("");
const { saving, error, run } = useSaveAction();
const addButton = useTemplateRef<HTMLButtonElement>("addButton");

async function load() {
  const { data, error: failure } = await listUserPasskeys();
  loadError.value = failure ? (failure.message ?? "could not load passkeys") : "";
  passkeys.value = data ?? [];
}

function nameOf(passkey: Passkey) {
  return passkey.name || "passkey";
}

function added(passkey: Passkey) {
  return passkey.createdAt ? `added ${dayText(passkey.createdAt)}` : undefined;
}

async function add() {
  if (saving.value) return;

  const isAdded = await run(async () => withPasskeyMessage(await addPasskey()));
  if (isAdded) await load();
}

async function remove(id: string) {
  if (saving.value) return;

  const isRemoved = await run(() => deletePasskey({ id }));
  if (!isRemoved) return;

  // The pressed button leaves with its row, so the focus needs a new place.
  addButton.value?.focus();
  await load();
}

onMounted(load);
</script>

<template>
  <PanelSection title="passkeys" hint="sign in with your device instead of a password">
    <SettingsRow
      v-for="passkey in passkeys"
      :key="passkey.id"
      :title="nameOf(passkey)"
      :hint="added(passkey)"
    >
      <Button
        :aria-label="`remove ${nameOf(passkey)}`"
        focusable-when-disabled
        :disabled="saving"
        @click="remove(passkey.id)"
      >
        remove
      </Button>
    </SettingsRow>

    <div class="flex flex-col items-start gap-2 p-4">
      <Button ref="addButton" focusable-when-disabled :disabled="saving" @click="add">
        <span class="i-lucide:fingerprint size-4" aria-hidden="true" />
        add a passkey
      </Button>
      <ErrorText :message="error || loadError" />
    </div>
  </PanelSection>
</template>
