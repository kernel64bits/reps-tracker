// Pure rules for sessions: no database, no clock. Times are epoch milliseconds.

export const AUTO_CLOSE_AFTER_MS = 60 * 60 * 1000;

// Returns the time an open session must be closed at, or null while it is still active.
export function autoCloseAt(startedAt: number, lastLoggedAt: number | null, now: number): number | null {
  const lastActivity = lastLoggedAt ?? startedAt;
  return now - lastActivity > AUTO_CLOSE_AFTER_MS ? lastActivity : null;
}

export type Phase = "warmup" | "workout";

// Stopwatch of an open session, derived from stored timestamps only.
export function stopwatch(s: { startedAt: number; warmupEndedAt: number | null }, now: number): { phase: Phase; ms: number } {
  return s.warmupEndedAt == null
    ? { phase: "warmup", ms: Math.max(0, now - s.startedAt) }
    : { phase: "workout", ms: Math.max(0, now - s.warmupEndedAt) };
}

export function formatClock(ms: number) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const mm = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export type SetValues = { reps: number; weight: number | null };
export type SetInputs = { reps: string; weight: string };

export const show = (n: number | null) => (n == null ? "" : String(n));

// Last session's values for set N, or its last set when it had fewer sets.
export function lastTimeFor(lastSets: Record<number, SetValues>, setNumber: number): SetValues | null {
  if (lastSets[setNumber]) return lastSets[setNumber];
  const numbers = Object.keys(lastSets).map(Number);
  return numbers.length ? lastSets[Math.max(...numbers)] : null;
}

// Inputs shown for a set:
// already logged here -> its values (correction); set N>1 after a logged set N-1 -> carry that forward;
// else last session's set N; else rep_min and no weight.
export function prefill(
  setNumber: number,
  current: Record<number, SetValues>,
  lastSets: Record<number, SetValues>,
  repMin: number,
): SetInputs {
  const source = current[setNumber] ?? (setNumber > 1 ? current[setNumber - 1] : undefined) ?? lastTimeFor(lastSets, setNumber);
  return source ? { reps: String(source.reps), weight: show(source.weight) } : { reps: String(repMin), weight: "" };
}

// Value after pressing -/+; typed commas are accepted, never below 0, no float noise.
export function stepValue(text: string, direction: 1 | -1, step: number): string {
  const current = Number(text.replace(",", "."));
  const base = Number.isFinite(current) ? current : 0;
  return String(Math.max(0, Math.round((base + direction * step) * 100) / 100));
}

// Parses typed reps/weight; weight may be empty (null). Returns null when invalid.
export function parseSet(inputs: SetInputs): SetValues | null {
  const repsText = inputs.reps.trim().replace(",", ".");
  const reps = repsText === "" ? NaN : Number(repsText);
  const weightText = inputs.weight.trim().replace(",", ".");
  const weight = weightText === "" ? null : Number(weightText);
  if (!Number.isInteger(reps) || reps < 0 || reps > 1000) return null;
  if (weight != null && (!Number.isFinite(weight) || weight < 0 || weight > 9999)) return null;
  return { reps, weight };
}

export const setKey = (exerciseId: string, n: number) => `${exerciseId}:${n}`;

// Next set to do: the first unlogged set after `from` (exercise order, then set order), else the first unlogged one.
export function nextSet(plan: { id: string; sets: number }[], done: Set<string>, from?: { exercise: number; set: number }) {
  const all = plan.flatMap((e, exercise) => Array.from({ length: e.sets }, (_, i) => ({ exercise, set: i + 1, key: setKey(e.id, i + 1) })));
  const open = all.filter((s) => !done.has(s.key));
  const after = from ? open.find((s) => s.exercise > from.exercise || (s.exercise === from.exercise && s.set > from.set)) : undefined;
  return after ?? open[0] ?? null;
}

export function durations(s: { startedAt: number; warmupEndedAt: number | null; endedAt: number | null }) {
  if (s.endedAt == null) return null;
  return {
    total: s.endedAt - s.startedAt,
    warmup: s.warmupEndedAt == null ? null : Math.min(s.warmupEndedAt, s.endedAt) - s.startedAt,
    workout: s.warmupEndedAt == null ? null : Math.max(0, s.endedAt - s.warmupEndedAt),
  };
}

export function formatMinutes(ms: number) {
  const min = Math.round(ms / 60000);
  return min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`;
}

// Dumbbell exercises: stored weights are totals (2 dumbbells), typed and shown per hand while logging.
export const perHandOf = (total: number | null) => (total == null ? null : round2(total / 2));
export const totalOfPerHand = (perHand: number | null) => (perHand == null ? null : round2(perHand * 2));

// "10×20 kg", or just "10" without weight (none or 0 kg). Per hand: "10×10 kg/hand".
export const formatSet = (v: SetValues, perHand = false) =>
  !v.weight ? String(v.reps) : perHand ? `${v.reps}×${perHandOf(v.weight)} kg/hand` : `${v.reps}×${v.weight} kg`;

// Rotation A, B, C, A...: the template after the one of the latest finished session (ids in template position order).
// No history, or that template is missing (deleted): the first template.
export function suggestNextTemplate(templateIds: string[], lastTemplateId: string | null): string | null {
  if (templateIds.length === 0) return null;
  const last = lastTemplateId == null ? -1 : templateIds.indexOf(lastTemplateId);
  return templateIds[(last + 1) % templateIds.length];
}

// Calendar day (YYYY-MM-DD) of an instant in the given time zone.
export function localDay(ms: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(ms);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

// "Last done" text from the latest finished session of a template, counted in calendar days.
export function lastDoneLabel(lastStartedAt: number | null, now: number, timeZone: string): string {
  if (lastStartedAt == null) return "Last done: never";
  const days = Math.round((Date.parse(localDay(now, timeZone)) - Date.parse(localDay(lastStartedAt, timeZone))) / 86_400_000);
  if (days <= 0) return "Last done: today";
  if (days === 1) return "Last done: yesterday";
  return `Last done: ${days} days ago`;
}

// ---- Progress feedback (double progression: reach rep_max on every set, then add weight and restart at rep_min) ----

const round2 = (n: number) => Math.round(n * 100) / 100;

export type Delta = { text: string; tone: "up" | "down" | "same" };

// "+1" / "−2" / "=" for reps, "+2.5 kg" / "−2.5 kg" / "=" for weight. Null without a comparison.
export function delta(current: number | null, last: number | null, unit = ""): Delta | null {
  if (current == null || last == null) return null;
  const diff = round2(current - last);
  if (diff === 0) return { text: "=", tone: "same" };
  return { text: `${diff > 0 ? "+" : "−"}${Math.abs(diff)}${unit}`, tone: diff > 0 ? "up" : "down" };
}

// Weight chip against last time's set: no weight counts as 0 kg (so 0 → 5 kg shows "+5 kg"), nothing when neither side used weight.
// Assisted exercises: less assistance is progress, so the sign stays but the tone is flipped.
export function weightDelta(current: number | null, last: SetValues | null, assisted = false): Delta | null {
  if (!last || (current ?? 0) === 0 && (last.weight ?? 0) === 0) return null;
  const d = delta(current ?? 0, last.weight ?? 0, " kg");
  return d && assisted && d.tone !== "same" ? { ...d, tone: d.tone === "up" ? "down" : "up" } : d;
}

export type LoadSuggestion = { weight: number; reps: number; text: string };

// "Time to increase": every logged set at the heaviest weight of last session reached repMax.
// Nothing for no history or when no weight was used (bodyweight).
// Assisted: the best set has the least assistance (no weight = 0), and the suggestion lowers it by one step, never below 0.
// Per hand: weights stay totals, the step is per dumbbell (so the total moves by twice the step) and the text speaks per hand.
export function suggestNextLoad(lastSets: Record<number, SetValues>, repMin: number, repMax: number, weightStep: number, assisted = false, perHand = false): LoadSuggestion | null {
  const kg = (n: number) => (perHand ? `${perHandOf(n)} kg/hand` : `${n} kg`);
  const step = perHand ? weightStep * 2 : weightStep;
  const sets = Object.keys(lastSets).map(Number).sort((a, b) => a - b).map((n) => lastSets[n]);
  if (assisted) {
    if (sets.length === 0) return null;
    const least = Math.min(...sets.map((s) => s.weight ?? 0));
    const atLeast = sets.filter((s) => (s.weight ?? 0) === least);
    if (least <= 0 || !atLeast.every((s) => s.reps >= repMax)) return null;
    const weight = Math.max(0, round2(least - step));
    return { weight, reps: repMin, text: `Last time: ${atLeast.map((s) => s.reps).join("/")} with ${least} kg assistance → try ${weight} kg × ${repMin}` };
  }
  const weights = sets.flatMap((s) => (s.weight == null ? [] : [s.weight]));
  if (weights.length === 0) return null;
  const top = Math.max(...weights);
  const atTop = sets.filter((s) => s.weight === top);
  if (!atTop.every((s) => s.reps >= repMax)) return null;
  const weight = round2(top + step);
  return { weight, reps: repMin, text: `Last time: ${atTop.map((s) => s.reps).join("/")} at ${kg(top)} → try ${kg(weight)} × ${repMin}` };
}

export type Recap = {
  sets: { reps: number; delta: Delta | null }[];
  total: number;
  totalDelta: Delta | null;
  volume: number | null; // sum of reps × kg, null when no weight was used (none or 0 kg)
  volumeDelta: Delta | null; // "+48 kg (+9%)" against last session
  newWeight: { weight: number; gain: number } | null; // assisted: the lowest assistance, gain = assistance removed
  assisted: boolean;
};

// Recap of a finished exercise against the same sets last time. newWeight: heaviest weight beats last session's heaviest
// (assisted: lowest assistance beats last session's lowest, and there is no volume).
export function buildRecap(current: Record<number, SetValues>, lastSets: Record<number, SetValues>, setCount: number, assisted = false): Recap {
  const numbers = Array.from({ length: setCount }, (_, i) => i + 1).filter((n) => current[n]);
  const hasLast = Object.keys(lastSets).length > 0;
  const total = numbers.reduce((sum, n) => sum + current[n].reps, 0);
  const lastTotal = Object.values(lastSets).reduce((sum, s) => sum + s.reps, 0);
  const maxOf = (sets: SetValues[]) => sets.reduce<number | null>((m, s) => (s.weight == null ? m : Math.max(m ?? 0, s.weight)), null);
  const volumeOf = (sets: SetValues[]) => (sets.some((x) => x.weight) ? round2(sets.reduce((sum, x) => sum + x.reps * (x.weight ?? 0), 0)) : null);
  const volume = assisted ? null : volumeOf(numbers.map((n) => current[n]));
  const lastVolume = assisted ? null : volumeOf(Object.values(lastSets));
  const volumeDiff = volume != null && lastVolume != null ? delta(volume, lastVolume, " kg") : null;
  const percent = volumeDiff && lastVolume ? Math.round(((volume! - lastVolume) / lastVolume) * 100) : null;
  const top = maxOf(numbers.map((n) => current[n]));
  const lastTop = maxOf(Object.values(lastSets));
  const leastOf = (sets: SetValues[]) => (sets.length ? Math.min(...sets.map((s) => s.weight ?? 0)) : null);
  const least = leastOf(numbers.map((n) => current[n]));
  const lastLeast = leastOf(Object.values(lastSets));
  const newWeight = assisted
    ? least != null && lastLeast != null && least < lastLeast ? { weight: least, gain: round2(lastLeast - least) } : null
    : top != null && lastTop != null && top > lastTop ? { weight: top, gain: round2(top - lastTop) } : null;
  return {
    sets: numbers.map((n) => ({ reps: current[n].reps, delta: delta(current[n].reps, lastSets[n]?.reps ?? null) })),
    total,
    totalDelta: hasLast ? delta(total, lastTotal) : null,
    volume,
    volumeDelta: volumeDiff && percent != null && volumeDiff.tone !== "same" ? { ...volumeDiff, text: `${volumeDiff.text} (${percent > 0 ? "+" : "−"}${Math.abs(percent)}%)` } : volumeDiff,
    newWeight,
    assisted,
  };
}

// "12 (+1) · 12 (=) · 10 (−2) · Total 34 (+2)"
export function formatRecap(r: Recap): string {
  const part = (label: string, d: Delta | null) => (d ? `${label} (${d.text})` : label);
  return [...r.sets.map((s) => part(String(s.reps), s.delta)), part(`Total ${r.total}`, r.totalDelta)].join(" · ");
}

// Start screen order: the suggested template first, then the others from least to most recently done
// (never done first). Ties keep the template order.
export function orderForStart<T extends { id: string; lastDoneAt: number | null }>(templates: T[], suggestedId: string | null): T[] {
  const rank = (t: T) => (t.id === suggestedId ? -2 : (t.lastDoneAt ?? -1));
  return templates.map((t, i) => ({ t, i })).sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i).map(({ t }) => t);
}
