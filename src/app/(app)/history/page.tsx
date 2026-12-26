import Link from "next/link";
import { Badge, Card, Page } from "@/components/ui";
import { SwipeRow } from "@/features/history/SwipeRow";
import { listHistory } from "@/features/history/queries";
import { durations, formatMinutes } from "@/features/sessions/logic";
import "@/features/exercises/exercises.css";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";

const dateFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function HistoryPage() {
  const { user } = await requireSession();
  const sessions = await listHistory(getPool(), user.id);
  return (
    <Page width="narrow">
      <h1>History</h1>
      <Card>
        {sessions.length === 0 ? <p style={{ padding: 16 }}>No sessions yet.</p> : null}
        <ul className="exercise-list">
          {sessions.map((s) => {
            const d = durations({ startedAt: s.started_at.getTime(), warmupEndedAt: null, endedAt: s.ended_at?.getTime() ?? null });
            return (
              <SwipeRow key={s.id} sessionId={s.id}>
                <Link className="exercise-item-main" href={s.status === "open" ? `/session/${s.id}` : `/history/${s.id}`}>
                  <strong>Session {s.template_name}</strong>
                  <span className="field-hint">{dateFormat.format(s.started_at)}{d ? ` · ${formatMinutes(d.total)}` : ""}</span>
                </Link>
                {s.status === "auto_closed" ? <Badge tone="warning">Auto-closed</Badge> : s.status === "open" ? <Badge tone="violet">In progress</Badge> : <Badge tone="success">Finished</Badge>}
              </SwipeRow>
            );
          })}
        </ul>
      </Card>
    </Page>
  );
}
