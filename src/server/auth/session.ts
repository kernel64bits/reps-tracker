import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

// Identity always comes from the verified session cookie, never from client-supplied ids.
export async function getSession() {
  return getAuth().api.getSession({ headers: await headers() });
}

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}
