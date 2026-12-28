<script setup lang="ts">
import { computed, ref } from "vue";
import { auth } from "void/client";
import { useRouter } from "@void/vue";
import { Button } from "@risinghq/ui/vapor/button";
import AuthPage from "@/components/auth/AuthPage.vue";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm.vue";
import PasskeySignIn from "@/components/auth/PasskeySignIn.vue";
import UsernameField from "@/components/auth/UsernameField.vue";
import ErrorText from "@/components/ui/ErrorText.vue";
import TextField from "@/components/ui/TextField.vue";
import type { Props } from "./login.server";

const props = defineProps<Props>();
const router = useRouter();
const email = ref("");
const password = ref("");
const name = ref("");
const username = ref("");
const mode = ref<"signin" | "signup" | "forgot">(props.isNew ? "signup" : "signin");
const error = ref("");
const loading = ref(false);

const look = computed(() =>
  mode.value === "signup"
    ? {
        title: "create an account",
        submit: "create account",
        question: "already have one?",
        other: { mode: "signin", label: "sign in" } as const,
      }
    : {
        title: "sign in",
        submit: "sign in",
        question: "new here?",
        other: { mode: "signup", label: "create an account" } as const,
      },
);

function show(next: "signin" | "signup" | "forgot") {
  error.value = "";
  mode.value = next;
}

// Better Auth client calls resolve to `{ data, error }` and may also throw.
async function unwrap(call: Promise<{ error?: { message?: string } | null }>) {
  const result = await call;
  if (result?.error) throw new Error(result.error.message ?? "authentication failed");
}

function authenticate() {
  if (mode.value !== "signup") {
    return auth.signIn.email({ email: email.value, password: password.value });
  }
  // `timeZone` is an input additional field, so set it during account creation.
  return auth.signUp.email({
    email: email.value,
    password: password.value,
    username: username.value.toLowerCase(),
    name: name.value || username.value,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
}

async function submit() {
  error.value = "";
  loading.value = true;
  try {
    await unwrap(authenticate());
    await router.visit(props.next);
  } catch (err) {
    error.value = err instanceof Error ? err.message : "authentication failed";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <ForgotPasswordForm v-if="mode === 'forgot'" @back="show('signin')" />

  <AuthPage v-else :title="look.title">
    <template #intro>
      {{ look.question }}
      <button type="button" class="accent-link text-[1em]" @click="show(look.other.mode)">
        {{ look.other.label }}
      </button>
    </template>

    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <template v-if="mode === 'signup'">
        <UsernameField v-model="username" />
        <TextField
          id="name"
          v-model="name"
          label="name"
          type="text"
          placeholder="optional"
          autocomplete="name"
        />
      </template>
      <TextField
        id="email"
        v-model="email"
        label="email"
        type="email"
        required
        placeholder="you@example.com"
        autocomplete="email"
      />
      <TextField
        id="password"
        v-model="password"
        label="password"
        type="password"
        required
        minlength="8"
        :autocomplete="mode === 'signup' ? 'new-password' : 'current-password'"
      />

      <ErrorText :message="error" />
      <Button
        type="submit"
        variant="primary"
        class="w-full"
        focusable-when-disabled
        :disabled="loading"
      >
        {{ loading ? "..." : look.submit }}
      </Button>
    </form>

    <div v-if="mode === 'signin'" class="flex flex-col gap-2">
      <PasskeySignIn :next="next" />
      <button
        type="button"
        class="min-h-11 self-center rounded font-mono text-xs quiet-link"
        @click="show('forgot')"
      >
        forgot password?
      </button>
    </div>
  </AuthPage>
</template>
