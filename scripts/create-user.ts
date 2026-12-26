import { loginToEmail } from "../src/features/auth/identifier";
import { getAuth } from "../src/server/auth/auth";
import { getPool } from "../src/server/db/client";

const USAGE = "Usage: npm run user:create -- <login> <password> [name]  (or set ADMIN_PASSWORD and omit <password>)";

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
  // Data without an owner (the seed of a fresh database) goes to the first account; later accounts find none and start empty.
  for (const table of ["exercise", "template", "workout_session"]) {
    await getPool().query(`UPDATE ${table} SET user_id = $1 WHERE user_id IS NULL`, [user.id]);
  }
  return user;
}

if (process.argv[1]?.endsWith("create-user.ts")) {
  // ADMIN_PASSWORD (set by scripts/admin.sh) keeps the password out of the process argument list.
  const [email, ...rest] = process.argv.slice(2);
  const password = process.env.ADMIN_PASSWORD || rest.shift();
  const nameParts = rest;
  if (!email || !password) throw new Error(USAGE);
  try {
    const user = await createUser({ email, password, name: nameParts.join(" ") || undefined });
    console.log(`Created account ${user.email}`);
  } finally {
    await getPool().end();
  }
}
