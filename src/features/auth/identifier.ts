// Single-user app: the login can be a plain name ("ronan"). Better Auth requires an email shape,
// so a login without "@" is stored and looked up as "<login>@reps.local".
export function loginToEmail(login: string): string {
  const value = login.trim().toLowerCase();
  return value.includes("@") ? value : `${value}@reps.local`;
}
