"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

// First click shows the warning inline with Confirm / Cancel; only "Confirm delete" submits the surrounding form.
export function DeleteButton({ message }: { message: string }) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <Button variant="danger" onClick={() => setArmed(true)}>Delete</Button>;
  return (
    <div className="delete-confirm" role="alert">
      <p className="field-hint">{message}</p>
      <div className="delete-confirm-actions">
        <Button type="submit" variant="danger">Confirm delete</Button>
        <Button variant="secondary" onClick={() => setArmed(false)}>Cancel</Button>
      </div>
    </div>
  );
}
