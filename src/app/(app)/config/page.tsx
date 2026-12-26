import { Button, Card, Icon, Page } from "@/components/ui";
import { ConfigItem } from "@/features/config/ConfigItem";
import { SortableList } from "@/features/config/SortableList";
import { DeleteButton } from "@/features/config/DeleteButton";
import { deleteExercise } from "@/features/exercises/actions";
import { ExerciseForm } from "@/features/exercises/ExerciseForm";
import "@/features/exercises/exercises.css";
import { addExercise, createTemplate, deleteTemplate, moveExercise, renameTemplate, reorderExercises } from "@/features/templates/actions";
import { listConfig } from "@/features/templates/queries";
import { TemplateNameForm } from "@/features/templates/TemplateNameForm";
import "@/features/templates/templates.css";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";

export default async function ConfigPage({ searchParams }: { searchParams: Promise<{ open?: string; exercise?: string }> }) {
  const { open, exercise: openExercise } = await searchParams;
  const { user } = await requireSession();
  const sessions = await listConfig(getPool(), user.id);
  return (
    <Page width="narrow">
      <h1>Config</h1>
      {sessions.map((s) => (
        <Card key={s.id}>
          <ConfigItem
            group="config-session"
            title={`Session ${s.name}`}
            brief={s.exercises.length ? s.exercises.map((e) => e.title).join(", ") : "No exercises yet"}
            open={s.id === open}
          >
            <TemplateNameForm action={renameTemplate} id={s.id} name={s.name} submit="Rename" />
            <div className="config-sublist">
              <SortableList
                onReorder={reorderExercises.bind(null, s.id)}
                items={s.exercises.map((e, i) => ({ id: e.id, node: (
                <ConfigItem
                  group={`config-exercise-${s.id}`}
                  title={e.title}
                  brief={`${e.set_count} × ${e.rep_min}-${e.rep_max} reps · +${e.weight_step} kg${e.is_bodyweight ? " · bodyweight" : ""}${e.is_assisted ? " · assisted" : ""}${e.is_per_hand ? " · per hand" : ""}`}
                  open={e.id === openExercise}
                >
                  <ExerciseForm exercise={e} templateId={s.id} setCount={e.set_count} />
                  <div className="template-row-actions">
                    {(["up", "down"] as const).map((direction) => (
                      <form key={direction} action={moveExercise}>
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="exercise_id" value={e.id} />
                        <input type="hidden" name="direction" value={direction} />
                        <Button type="submit" variant="secondary" aria-label={`Move ${e.title} ${direction}`} disabled={direction === "up" ? i === 0 : i === s.exercises.length - 1}>
                          <Icon name={direction === "up" ? "arrowUp" : "arrowDown"} />
                        </Button>
                      </form>
                    ))}
                    <form action={deleteExercise}>
                      <input type="hidden" name="id" value={e.id} />
                      <DeleteButton message={`Delete ${e.title}? Its logged sets are deleted too.`} />
                    </form>
                  </div>
                </ConfigItem>
                ) }))}
              />
            </div>
            <form action={addExercise} className="template-add">
              <input type="hidden" name="id" value={s.id} />
              <input name="title" className="field-control" placeholder="New exercise" aria-label={`New exercise in session ${s.name}`} required />
              <Button type="submit">Add</Button>
            </form>
            <form action={deleteTemplate}>
              <input type="hidden" name="id" value={s.id} />
              <DeleteButton message={`Delete session ${s.name} and its exercises? Past workouts stay in history and stats.`} />
            </form>
          </ConfigItem>
        </Card>
      ))}
      <Card style={{ padding: 16 }}>
        <TemplateNameForm action={createTemplate} submit="Create session" />
      </Card>
    </Page>
  );
}
