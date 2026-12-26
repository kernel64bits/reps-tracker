import { notFound, redirect } from "next/navigation";
import { Badge, Button, Card, Page } from "@/components/ui";
import { DeleteButton } from "@/features/config/DeleteButton";
import { correctComment, correctSet, deleteSessionAndLeave } from "@/features/history/actions";
import { DELETE_SESSION_WARNING } from "@/features/history/messages";
import { getHistorySets } from "@/features/history/queries";
import { durations, formatMinutes } from "@/features/sessions/logic";
import { getSession } from "@/features/sessions/queries";
import { StreakCelebration } from "@/features/stats/StreakCelebration";
import "@/features/history/history.css";
import "@/features/sessions/sessions.css";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";

const dateFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function HistoryDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ streak?: string }> }) {
  const { user } = await requireSession();
  const db = getPool();
  const session = await getSession(db, user.id, (await params).id);
  if (!session) notFound();
  if (session.status === "open") redirect(`/session/${session.id}`);
  const streak = Number((await searchParams).streak);
  const groups = await getHistorySets(db, session.id);
  const d = durations({ startedAt: session.started_at.getTime(), warmupEndedAt: session.warmup_ended_at?.getTime() ?? null, endedAt: session.ended_at?.getTime() ?? null });
  return (
    <Page width="narrow">
      {Number.isInteger(streak) && streak > 0 ? <StreakCelebration weeks={streak} /> : null}
      <h1>Session {session.template_name}</h1>
      <p className="field-hint">
        {dateFormat.format(session.started_at)}{" "}
        {session.status === "auto_closed" ? <Badge tone="warning">Auto-closed</Badge> : <Badge tone="success">Finished</Badge>}
      </p>
      {d ? (
        <p className="field-hint">
          Total {formatMinutes(d.total)}{d.warmup != null ? ` · warmup ${formatMinutes(d.warmup)}` : ""}{d.workout != null ? ` · workout ${formatMinutes(d.workout)}` : ""}
        </p>
      ) : null}
      <Card>
        {groups.length === 0 ? <p style={{ padding: 16 }}>No sets logged.</p> : null}
        {groups.map((g) => (
          <div key={g.exercise_id} className="history-ex">
            <strong>{g.title}</strong>
            {g.sets.map((s) => (
              <form key={s.set_number} action={correctSet} className="history-set">
                <input type="hidden" name="session_id" value={session.id} />
                <input type="hidden" name="exercise_id" value={g.exercise_id} />
                <input type="hidden" name="set_number" value={s.set_number} />
                <span>Set {s.set_number}</span>
                <input name="reps" className="field-control" defaultValue={s.reps} inputMode="numeric" aria-label={`${g.title} set ${s.set_number} reps`} />
                {s.is_bodyweight ? (
                  <input type="hidden" name="weight" value="0" />
                ) : (
                  <>
                    <span>×</span>
                    <input name="weight" className="field-control" defaultValue={s.weight ?? ""} inputMode="decimal" placeholder="kg" aria-label={`${g.title} set ${s.set_number} weight (kg)`} />
                  </>
                )}
                <Button type="submit" variant="secondary" aria-label={`Save ${g.title} set ${s.set_number}`}>Save</Button>
              </form>
            ))}
            <form action={correctComment}>
              <input type="hidden" name="session_id" value={session.id} />
              <input type="hidden" name="exercise_id" value={g.exercise_id} />
              <input name="comment" className="field-control history-comment" defaultValue={g.comment ?? ""} placeholder="Note" aria-label={`${g.title} note`} />
              <Button type="submit" variant="secondary" aria-label={`Save ${g.title} note`}>Save note</Button>
            </form>
          </div>
        ))}
      </Card>
      <form action={deleteSessionAndLeave} className="history-delete">
        <input type="hidden" name="session_id" value={session.id} />
        <DeleteButton message={DELETE_SESSION_WARNING} />
      </form>
    </Page>
  );
}
