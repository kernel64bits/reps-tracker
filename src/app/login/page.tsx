import { redirect } from "next/navigation";
import { Card } from "@/components/ui";
import { LoginForm } from "@/features/auth/LoginForm";
import "@/features/auth/auth.css";
import { getSession } from "@/server/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// /login also serves as the liveness probe: it renders without a session and without touching PostgreSQL
// when no cookie is present.
export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return (
    <main className="auth-page">
      <Card className="auth-card">
        <h1>Sign in</h1>
        <LoginForm />
      </Card>
    </main>
  );
}
