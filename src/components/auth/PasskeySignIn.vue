<script setup lang="ts">
import { Button } from "@risinghq/ui/vapor/button";
import ErrorText from "@/components/ui/ErrorText.vue";
import { useSaveAction } from "@/composables/useSaveAction";
import { withPasskeyMessage } from "@/shared/passkey-errors";
import { leaveFor } from "@/shell/leave-for";

const props = defineProps<{ next: string }>();
const signIn = useSaveAction();

async function askForPasskey() {
  const { signInWithPasskey } = await import("@/passkey-client");
  return withPasskeyMessage(await signInWithPasskey());
}

async function submit() {
  if (await signIn.run(askForPasskey)) await leaveFor(props.next);
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <Button class="w-full" focusable-when-disabled :disabled="signIn.saving.value" @click="submit">
      {{ signIn.saving.value ? "..." : "sign in with a passkey" }}
    </Button>
    <ErrorText :message="signIn.error.value" />
  </div>
</template>
