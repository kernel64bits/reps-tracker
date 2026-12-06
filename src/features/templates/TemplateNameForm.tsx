"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { TemplateFormState } from "./actions";

type Action = (prev: TemplateFormState, form: FormData) => Promise<TemplateFormState>;

// Used to create a template (no id) and to rename one (hidden id).
export function TemplateNameForm({ action, id, name = "", submit }: { action: Action; id?: string; name?: string; submit: string }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="template-name-form" noValidate>
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <div className="field">
        <label htmlFor={`name-${id ?? "new"}`}>Name</label>
        <input id={`name-${id ?? "new"}`} name="name" className="field-control" defaultValue={name} placeholder="e.g. C" aria-invalid={!!state?.error} />
        {state?.error ? <p className="field-error">{state.error}</p> : null}
      </div>
      <Button type="submit" disabled={pending}>{submit}</Button>
    </form>
  );
}
