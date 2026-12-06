export type ExerciseValues = {
  title: string;
  description: string;
  rep_min: number;
  rep_max: number;
  weight_step: number;
  is_bodyweight: boolean;
  is_assisted: boolean;
  is_per_hand: boolean;
};
export const DEFAULT_WEIGHT_STEP = 2.5;
const validStep = (n: number) => n > 0 && n <= 100;
export type ExerciseErrors = Partial<Record<"title" | "rep_min" | "rep_max" | "weight_step" | "is_assisted" | "is_per_hand", string>>;

// Parses the raw form fields; returns either clean values or field errors.
export function parseExercise(form: FormData): { values: ExerciseValues; errors: ExerciseErrors } {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const num = (name: string) => (text(name) === "" ? NaN : Number(text(name).replace(",", ".")));
  const isBodyweight = form.get("is_bodyweight") === "on";
  const isAssisted = form.get("is_assisted") === "on";
  const isPerHand = form.get("is_per_hand") === "on";
  const values: ExerciseValues = {
    title: text("title"),
    description: text("description"),
    rep_min: num("rep_min"),
    rep_max: num("rep_max"),
    // Hidden in the form for bodyweight exercises (it keeps its value): anything unusable falls back to the default.
    weight_step: isBodyweight && !validStep(num("weight_step")) ? DEFAULT_WEIGHT_STEP : num("weight_step"),
    is_bodyweight: isBodyweight,
    is_assisted: isAssisted,
    is_per_hand: isPerHand,
  };
  const errors: ExerciseErrors = {};
  if (!values.title) errors.title = "Title is required.";
  if (!Number.isInteger(values.rep_min) || values.rep_min <= 0) errors.rep_min = "Enter a whole number above 0.";
  if (!Number.isInteger(values.rep_max)) errors.rep_max = "Enter a whole number.";
  else if (!errors.rep_min && values.rep_max < values.rep_min) errors.rep_max = "Max reps must be at least min reps.";
  if (isBodyweight && isAssisted) errors.is_assisted = "An exercise cannot be both bodyweight and assisted.";
  if (isPerHand && (isBodyweight || isAssisted)) errors.is_per_hand = "A per-hand exercise cannot be bodyweight or assisted.";
  if (!validStep(values.weight_step)) errors.weight_step = "Enter a weight step above 0 (kg).";
  return { values, errors };
}
