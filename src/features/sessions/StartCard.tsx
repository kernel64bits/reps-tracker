"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui";

// Whole card toggles its <details>; the summary and the start button keep their own behaviour.
export function StartCard({ children }: { children: ReactNode }) {
  return (
    <Card
      className="start-card"
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("summary, button, a, input")) return;
        const details = e.currentTarget.querySelector("details");
        if (details) details.open = !details.open;
      }}
    >
      {children}
    </Card>
  );
}
