import Link from "next/link";
import { Badge, Button, Card, LinkButton, Page } from "@/components/ui";
import { setArchived } from "@/features/exercises/actions";
import { listExercises } from "@/features/exercises/queries";
import "@/features/exercises/exercises.css";

export default async function ExercisesPage({ searchParams }: { searchParams: Promise<{ archived?: string }> }) {
  const showArchived = (await searchParams).archived === "1";
  const exercises = await listExercises(showArchived);
  return (
    <Page>
      <div className="exercise-list-head">
        <h1>Exercises</h1>
        <LinkButton href="/config/exercises/new">New exercise</LinkButton>
      </div>
      <Link href={showArchived ? "/config/exercises" : "/config/exercises?archived=1"}>
        {showArchived ? "Hide archived" : "Show archived"}
      </Link>
      <Card>
        {exercises.length === 0 ? <p style={{ padding: 16 }}>No exercises.</p> : null}
        <ul className="exercise-list">
          {exercises.map((e) => (
            <li key={e.id} className="exercise-item">
              <div className="exercise-item-main">
                <strong>{e.title}</strong>
                <span className="field-hint">
                  {e.rep_min}-{e.rep_max} reps · step {e.weight_step} kg{e.is_bodyweight ? " · bodyweight" : ""}
                  {e.description ? ` · ${e.description}` : ""}
                </span>
                {e.archived ? <span><Badge>Archived</Badge></span> : null}
              </div>
              <div className="exercise-item-actions">
                <LinkButton href={`/config/exercises/${e.id}`} variant="secondary">Edit</LinkButton>
                <form action={setArchived}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="archived" value={String(!e.archived)} />
                  <Button type="submit" variant="ghost">{e.archived ? "Unarchive" : "Archive"}</Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
