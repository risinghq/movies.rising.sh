import { createAuthClient } from "void/client";
import { passkeyClient } from "@better-auth/passkey/client";

// Large, and few visitors use a passkey: import it only when one is asked for.
const client = createAuthClient({ basePath: "/api/auth", plugins: [passkeyClient()] });

export const signInWithPasskey = () => client.signIn.passkey();
export const { listUserPasskeys, addPasskey, deletePasskey } = client.passkey;
