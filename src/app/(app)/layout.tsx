import { AppShell } from "@/features/shell/AppShell";
import "@/features/shell/shell.css";
import { requireSession } from "@/server/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  return <AppShell user={{ name: session.user.name }}>{children}</AppShell>;
}
