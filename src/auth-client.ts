import type { RatingSystem } from "@/domain/rating";
import type { AvatarColor, Visibility } from "@/shared/types/identity";

type AuthResult = { error: { code?: string; message?: string } | null };

type NewAccount = {
  email: string;
  password: string;
  username: string;
  name: string;
  timeZone: string;
};

type UserChanges = {
  name?: string;
  username?: string;
  avatarEmoji?: string;
  avatarColor?: AvatarColor;
  visibility?: Visibility;
  ratingSystem?: RatingSystem;
  timeZone?: string;
};

type PasswordChange = {
  currentPassword: string;
  newPassword: string;
  revokeOtherSessions: boolean;
};

async function post(path: string, body: object): Promise<AuthResult> {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.ok) return { error: null };

  const failure = (await response.json().catch(() => ({}))) as { code?: string; message?: string };
  return { error: failure };
}

/**
 * The Better Auth endpoints the forms use. Its own client also keeps a live session,
 * which no page here reads. Passkeys need the browser ceremony: see `passkey-client.ts`.
 */
export const auth = {
  signIn: (account: { email: string; password: string }) => post("sign-in/email", account),
  signUp: (account: NewAccount) => post("sign-up/email", account),
  signOut: () => post("sign-out", {}),
  updateUser: (changes: UserChanges) => post("update-user", changes),
  changePassword: (change: PasswordChange) => post("change-password", change),
  requestPasswordReset: (request: { email: string; redirectTo: string }) =>
    post("request-password-reset", request),
  resetPassword: (reset: { newPassword: string; token: string }) => post("reset-password", reset),
};
