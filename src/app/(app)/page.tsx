import { Card, LinkButton, Page, Button } from "@/components/ui";
import { startSession } from "@/features/sessions/actions";
import { getOpenSession } from "@/features/sessions/queries";
import "@/features/sessions/sessions.css";
import { listTemplates } from "@/features/templates/queries";
import { getPool } from "@/server/db/client";

export default async function HomePage() {
  const db = getPool();
  const open = await getOpenSession(db);
  const templates = open ? [] : await listTemplates(db);
  return (
    <Page width="narrow">
      <h1>Reps tracker</h1>
      {open ? (
        <Card className="home-actions">
          <p>Session {open.template_name} in progress.</p>
          <LinkButton href={`/session/${open.id}`} size="large">Resume session</LinkButton>
        </Card>
      ) : (
        <Card className="home-actions">
          <p>Start a session</p>
          {templates.map((t) => (
            <form key={t.id} action={startSession}>
              <input type="hidden" name="template_id" value={t.id} />
              <Button type="submit" className="button--large" style={{ width: "100%" }}>Start session {t.name}</Button>
            </form>
          ))}
        </Card>
      )}
    </Page>
  );
}
