<script setup lang="ts">
import { ref } from "vue";
import { auth } from "void/client";
import { useRouter } from "@void/vue";
import { Button } from "@risinghq/ui/vapor/button";
import type { Props } from "./welcome.server";
import AuthPage from "@/components/auth/AuthPage.vue";
import UsernameField from "@/components/auth/UsernameField.vue";
import ErrorText from "@/components/ui/ErrorText.vue";
import { useSaveAction } from "@/composables/useSaveAction";
import { isValidUsername } from "@/shared/types/identity";

const props = defineProps<Props>();
const router = useRouter();
const username = ref(props.suggestion);
const save = useSaveAction();

async function submit() {
  const handle = username.value.toLowerCase();
  if (!isValidUsername(handle)) return;
  const ok = await save.run(() => auth.updateUser({ username: handle }));
  if (ok) await router.visit(props.next);
}
</script>

<template>
  <AuthPage title="choose a username">
    <template #intro>
      your profile lives at its address. a private profile is still yours to see.
    </template>

    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <UsernameField v-model="username" />

      <ErrorText :message="save.error.value" />
      <Button
        type="submit"
        variant="primary"
        class="w-full"
        focusable-when-disabled
        :disabled="save.saving.value || !isValidUsername(username.toLowerCase())"
      >
        {{ save.saving.value ? "..." : "continue" }}
      </Button>
    </form>
  </AuthPage>
</template>
