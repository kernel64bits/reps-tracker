import { notFound } from "next/navigation";
import { Badge, Button, Card, Icon, Page } from "@/components/ui";
import { addExercise, moveExercise, removeExercise, renameTemplate, setCount } from "@/features/templates/actions";
import { getTemplate, listAddableExercises, listTemplateExercises } from "@/features/templates/queries";
import { TemplateNameForm } from "@/features/templates/TemplateNameForm";
import "@/features/templates/templates.css";
import { getPool } from "@/server/db/client";

export default async function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const db = getPool();
  const template = await getTemplate(db, (await params).id);
  if (!template) notFound();
  const [items, addable] = await Promise.all([listTemplateExercises(db, template.id), listAddableExercises(db, template.id)]);
  const hidden = <input type="hidden" name="id" value={template.id} />;
  return (
    <Page width="narrow">
      <h1>Session {template.name}</h1>
      <Card style={{ padding: 16 }}>
        <TemplateNameForm action={renameTemplate} id={template.id} name={template.name} submit="Rename" />
      </Card>
      <Card>
        {items.length === 0 ? <p style={{ padding: 16 }}>No exercises yet.</p> : null}
        {items.map((item, i) => (
          <div key={item.exercise_id} className="template-row">
            <div className="template-row-title">
              <strong>{item.title}</strong>
              {item.archived ? <> <Badge>Archived</Badge></> : null}
            </div>
            <div className="template-row-actions">
              <form action={setCount}>
                {hidden}
                <input type="hidden" name="exercise_id" value={item.exercise_id} />
                <input name="set_count" className="field-control template-count" defaultValue={item.set_count} inputMode="numeric" aria-label={`Sets for ${item.title}`} />
                <Button type="submit" variant="secondary">Set</Button>
              </form>
              {(["up", "down"] as const).map((direction) => (
                <form key={direction} action={moveExercise}>
                  {hidden}
                  <input type="hidden" name="exercise_id" value={item.exercise_id} />
                  <input type="hidden" name="direction" value={direction} />
                  <Button type="submit" variant="secondary" aria-label={`Move ${item.title} ${direction}`} disabled={direction === "up" ? i === 0 : i === items.length - 1}>
                    <Icon name={direction === "up" ? "arrowUp" : "arrowDown"} />
                  </Button>
                </form>
              ))}
              <form action={removeExercise}>
                {hidden}
                <input type="hidden" name="exercise_id" value={item.exercise_id} />
                <Button type="submit" variant="ghost" aria-label={`Remove ${item.title}`}><Icon name="trash" /></Button>
              </form>
            </div>
          </div>
        ))}
        {addable.length ? (
          <form action={addExercise} className="template-add">
            {hidden}
            <select name="exercise_id" className="field-control" aria-label="Exercise to add">
              {addable.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
            <Button type="submit">Add</Button>
          </form>
        ) : null}
      </Card>
    </Page>
  );
}
