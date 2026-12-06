// Single-user app: the login can be any text ("ronan", "Ronan G."). Better Auth requires an email
// shape, so a login without "@" is stored and looked up as "<login>@reps.local", with characters
// that are not email-safe encoded as "+<hex>". Logins are case-insensitive.
export function loginToEmail(login: string): string {
  const value = login.trim().toLowerCase();
  if (value.includes("@") && !/\s/.test(value)) return value;
  const local = [...value].map((c) => (/[a-z0-9._-]/.test(c) ? c : `+${c.codePointAt(0)!.toString(16)}`)).join("");
  return `${local}@reps.local`;
}
