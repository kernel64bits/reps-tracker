import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { readAuthEnv } from "../config/env";
import { getPool } from "../db/client";

const globalAuth = globalThis as unknown as { repsAuth?: ReturnType<typeof createAuth> };

function createAuth() {
  const env = readAuthEnv();
  // Vercel previews have a per-deployment host; production sets BETTER_AUTH_URL explicitly.
  const baseURL = env.BETTER_AUTH_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);
  const vercelOrigins = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].filter(Boolean).map((host) => `https://${host}`);
  return betterAuth({
    database: getPool(),
    secret: env.BETTER_AUTH_SECRET,
    baseURL,
    trustedOrigins: [...env.BETTER_AUTH_TRUSTED_ORIGINS, ...vercelOrigins, ...(baseURL ? [baseURL] : [])],
    // Single user: no public sign-up (accounts come from scripts/create-user.ts), no email verification, no password reset.
    emailAndPassword: { enabled: true, disableSignUp: true, requireEmailVerification: false, minPasswordLength: 1 },
    // 30-day sessions, refreshed (rolling) at most once a day.
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    advanced: { database: { generateId: "uuid" } },
    plugins: [nextCookies()],
  });
}

// Created on first use so that importing this module (for example during `next build`) does not need the secret.
export function getAuth() {
  if (!globalAuth.repsAuth) globalAuth.repsAuth = createAuth();
  return globalAuth.repsAuth;
}
