import { notFound } from "next/navigation";
import { readFeatureFlags } from "@/server/config/env";

// Everything under /dev is development-only. Pages here are hidden (404) unless their feature flag is on.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default function DevLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!readFeatureFlags().designSystem) {
    notFound();
  }
  return children;
}
