"use client";

import { loginToEmail } from "./identifier";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { authClient } from "./auth-client";

export function LoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const result = await authClient.signIn.email({
      email: loginToEmail(String(form.get("email") ?? "")),
      password: String(form.get("password") ?? ""),
    });
    setPending(false);
    // One message for every failure, so the form does not reveal which accounts exist.
    if (result.error) {
      setError("Email or password is incorrect, or sign-in is unavailable. Try again.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="email">Login</label>
        <input id="email" name="email" type="text" className="field-control" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="field-control" autoComplete="current-password" required />
      </div>
      {error ? <p role="alert" className="field-error">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
