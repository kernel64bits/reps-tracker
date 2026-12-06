import { notFound } from "next/navigation";
import { Page } from "@/components/ui";
import { ExerciseForm } from "@/features/exercises/ExerciseForm";
import { getExercise } from "@/features/exercises/queries";
import "@/features/exercises/exercises.css";

export default async function EditExercisePage({ params }: { params: Promise<{ id: string }> }) {
  const exercise = await getExercise((await params).id);
  if (!exercise) notFound();
  return (
    <Page width="narrow">
      <h1>Edit exercise</h1>
      <ExerciseForm exercise={exercise} />
    </Page>
  );
}
