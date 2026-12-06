import { loginToEmail } from "../src/features/auth/identifier";
import { getAuth } from "../src/server/auth/auth";
import { getPool } from "../src/server/db/client";

const USAGE = "Usage: npm run user:create -- <login> <password> [name]";

// Account creation is script-only: public sign-up is disabled. Better Auth hashes the password.
export async function createUser({ email, password, name }: { email: string; password: string; name?: string }) {
  const ctx = await getAuth().$context;
  const normalized = loginToEmail(email);
  if (password.length < ctx.password.config.minPasswordLength) throw new Error("Password is too short");
  if (await ctx.internalAdapter.findUserByEmail(normalized, { includeAccounts: false })) throw new Error("An account with this email already exists");
  const user = await ctx.internalAdapter.createUser({ email: normalized, name: name ?? normalized, emailVerified: false }, { method: "email-password" });
  await ctx.internalAdapter.linkAccount({
    userId: user.id,
    providerId: "credential",
    accountId: user.id,
    password: await ctx.password.hash(password),
  });
  return user;
}

if (process.argv[1]?.endsWith("create-user.ts")) {
  const [email, password, ...nameParts] = process.argv.slice(2);
  if (!email || !password) throw new Error(USAGE);
  try {
    const user = await createUser({ email, password, name: nameParts.join(" ") || undefined });
    console.log(`Created account ${user.email}`);
  } finally {
    await getPool().end();
  }
}
