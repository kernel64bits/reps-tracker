import { loginToEmail } from "../src/features/auth/identifier";
import { getAuth } from "../src/server/auth/auth";
import { getPool } from "../src/server/db/client";

const USAGE = "Usage: npm run user:password -- <login> <password>  (or set ADMIN_PASSWORD and omit <password>)";

// Changes only the password of an existing account and signs it out everywhere. Its data is untouched.
export async function setPassword({ email, password }: { email: string; password: string }) {
  const ctx = await getAuth().$context;
  if (password.length < ctx.password.config.minPasswordLength) throw new Error("Password is too short");
  const found = await ctx.internalAdapter.findUserByEmail(loginToEmail(email), { includeAccounts: false });
  if (!found) throw new Error("No account with this email");
  await ctx.internalAdapter.updatePassword(found.user.id, await ctx.password.hash(password));
  await ctx.internalAdapter.deleteUserSessions(found.user.id);
  return found.user;
}

if (process.argv[1]?.endsWith("set-password.ts")) {
  // ADMIN_PASSWORD (set by scripts/admin.sh) keeps the password out of the process argument list.
  const [email, argument] = process.argv.slice(2);
  const password = process.env.ADMIN_PASSWORD || argument;
  if (!email || !password) throw new Error(USAGE);
  try {
    const user = await setPassword({ email, password });
    console.log(`Password changed for ${user.email}`);
  } finally {
    await getPool().end();
  }
}
