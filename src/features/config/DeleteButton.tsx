"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import "./delete-button.css";

// First click shows the warning inline with Confirm / Cancel; only "Confirm delete" submits the surrounding form.
export function DeleteButton({ message }: { message: string }) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <Button variant="danger" onClick={() => setArmed(true)}>Delete</Button>;
  return <DeleteConfirm message={message} onCancel={() => setArmed(false)} />;
}

export function DeleteConfirm({ message, onCancel }: { message: string; onCancel: () => void }) {
  return (
    <div className="delete-confirm" role="alert">
      <p className="field-hint">{message}</p>
      <div className="delete-confirm-actions">
        <Button type="submit" variant="danger">Confirm delete</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
