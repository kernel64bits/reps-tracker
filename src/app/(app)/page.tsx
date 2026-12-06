import { AnimatedDetails } from "@/components/AnimatedDetails";
import { Badge, Button, Card, LinkButton, Page } from "@/components/ui";
import { startSession } from "@/features/sessions/actions";
import { getOpenSession, getStartChoices } from "@/features/sessions/queries";
import { StartCard } from "@/features/sessions/StartCard";
import "@/features/sessions/sessions.css";
import { getPool } from "@/server/db/client";

export default async function HomePage() {
  const db = getPool();
  const open = await getOpenSession(db);
  const choices = open ? null : await getStartChoices(db);
  return (
    <Page width="narrow">
      <h1>Reps tracker</h1>
      {open ? (
        <Card className="home-actions">
          <p>Session {open.template_name} in progress.</p>
          <LinkButton href={`/session/${open.id}`} size="large">Resume session</LinkButton>
        </Card>
      ) : (
        <section className="start-list" aria-label="Start a session">
          <h2>Start a session</h2>
          {choices!.templates.map((t) => {
            const suggested = t.id === choices!.suggestedId;
            return (
              <StartCard key={t.id}>
                <AnimatedDetails group="start-session" open={suggested}>
                  <summary className="start-card-head">
                    <h3>{t.name}</h3>
                    {suggested && <Badge tone="violet">Suggested next</Badge>}
                    <span className="start-last">{t.lastDone}</span>
                  </summary>
                  <div className="start-body">
                  <ul className="start-exercises">
                    {t.exercises.map((e) => (
                      <li key={e.title}>
                        {e.title} <span>· {e.set_count} {e.set_count === 1 ? "set" : "sets"}</span>
                      </li>
                    ))}
                  </ul>
                  <form action={startSession}>
                    <input type="hidden" name="template_id" value={t.id} />
                    <Button type="submit" variant={suggested ? "primary" : "secondary"} className="button--large" style={{ width: "100%" }}>
                      Start session {t.name}
                    </Button>
                  </form>
                  </div>
                </AnimatedDetails>
              </StartCard>
            );
          })}
        </section>
      )}
    </Page>
  );
}
