import { Page } from "@/components/ui";
import { ExerciseForm } from "@/features/exercises/ExerciseForm";
import "@/features/exercises/exercises.css";

export default function NewExercisePage() {
  return (
    <Page width="narrow">
      <h1>New exercise</h1>
      <ExerciseForm />
    </Page>
  );
}
