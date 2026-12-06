"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { authClient } from "@/features/auth/auth-client";

export function Disconnect() {
  const router = useRouter();

  async function disconnect() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <Button variant="secondary" onClick={disconnect}>
      Disconnect
    </Button>
  );
}
