<script setup lang="ts">
import { auth } from "@/auth-client";
import { useRouter } from "@void/vue";
import { Button } from "@risinghq/ui/vapor/button";
import ErrorText from "@/components/ui/ErrorText.vue";
import { useSaveAction } from "@/composables/useSaveAction";
import { withPasskeyMessage } from "@/shared/passkey-errors";

const props = defineProps<{ next: string }>();
const router = useRouter();
const signIn = useSaveAction();

async function submit() {
  if (await signIn.run(async () => withPasskeyMessage(await auth.signIn.passkey())))
    await router.visit(props.next);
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
