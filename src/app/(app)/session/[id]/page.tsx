import { notFound, redirect } from "next/navigation";
import { Button, Page } from "@/components/ui";
import { finishSession, startWorkout } from "@/features/sessions/actions";
import { getLastComments, getLastTime, getLoggedSets, getPlan, getSession } from "@/features/sessions/queries";
import { SetLogger } from "@/features/sessions/SetLogger";
import { Stopwatch } from "@/features/sessions/Stopwatch";
import "@/features/sessions/sessions.css";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireSession();
  const db = getPool();
  const session = await getSession(db, user.id, (await params).id);
  if (!session) notFound();
  if (session.status !== "open") redirect(`/history/${session.id}`);

  const hidden = <input type="hidden" name="id" value={session.id} />;
  const stopwatch = (
    <Stopwatch startedAt={session.started_at.getTime()} warmupEndedAt={session.warmup_ended_at?.getTime() ?? null} serverNow={Number(new Date())} />
  );

  if (!session.warmup_ended_at) {
    return (
      <Page width="narrow">
        <h1>Session {session.template_name}</h1>
        {stopwatch}
        <p>Warm up, then start the workout.</p>
        <form action={startWorkout}>
          {hidden}
          <Button type="submit" className="button--large">Start workout</Button>
        </form>
      </Page>
    );
  }

  if (!session.template_id) notFound();
  const plan = await getPlan(db, session.template_id);
  const ids = plan.map((e) => e.id);
  const [logged, lastTime, lastComments] = await Promise.all([
    getLoggedSets(db, session.id),
    getLastTime(db, ids, session.id),
    getLastComments(db, ids, session.id),
  ]);
  return (
    <Page width="narrow">
      <h1>Session {session.template_name}</h1>
      {stopwatch}
      <SetLogger sessionId={session.id} plan={plan} logged={logged} lastTime={lastTime} lastComments={lastComments} />
      <form action={finishSession} className="session-actions">
        {hidden}
        <Button type="submit" variant="secondary">Finish session</Button>
      </form>
    </Page>
  );
}
