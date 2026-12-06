import { Card, LinkButton, Page } from "@/components/ui";
import { createTemplate } from "@/features/templates/actions";
import { listTemplates } from "@/features/templates/queries";
import { TemplateNameForm } from "@/features/templates/TemplateNameForm";
import "@/features/templates/templates.css";
import { getPool } from "@/server/db/client";

export default async function TemplatesPage() {
  const templates = await listTemplates(getPool());
  return (
    <Page width="narrow">
      <h1>Templates</h1>
      <Card>
        {templates.map((t) => (
          <div key={t.id} className="template-row">
            <div className="template-row-title">
              <strong>Session {t.name}</strong>
              <div className="field-hint">{t.exercise_count} exercises</div>
            </div>
            <LinkButton href={`/config/templates/${t.id}`} variant="secondary">Edit</LinkButton>
          </div>
        ))}
      </Card>
      <Card style={{ padding: 16 }}>
        <TemplateNameForm action={createTemplate} submit="Create template" />
      </Card>
    </Page>
  );
}
