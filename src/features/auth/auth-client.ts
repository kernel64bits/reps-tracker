import { createAuthClient } from "better-auth/react";

// Uses the current origin, so the same client works on localhost, previews and production.
export const authClient = createAuthClient();
