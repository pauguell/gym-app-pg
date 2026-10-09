import { supabase } from "@/integrations/supabase/app-client";

export const EXERCISE_TYPES = ["strength", "cardio", "isometric"] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export type Exercise = {
  id: string;
  name: string;
  category: string;
  exercise_type?: ExerciseType | null;
  track_weight?: boolean | null;
  track_reps?: boolean | null;
  track_duration?: boolean | null;
};

export type WorkoutSet = {
  id: string;
  exercise_id: string;
  performed_on: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  duration_min: number | null;
  notes: string | null;
  created_at: string;
};

export type SetWithExercise = WorkoutSet & { exercise: Exercise };

export const CATEGORIES = [
  "Pit",
  "Esquena",
  "Cames",
  "Espatlles",
  "Braços",
  "Core",
  "Cardio",
  "Cames / Espatlles",
  "Altres",
] as const;

export async function fetchExercises(): Promise<Exercise[]> {
  const { data, error } = await supabase
    .from("exercises")
    .select("*")
    .order("name");
  if (error) throw error;
  return ((data ?? []) as unknown) as Exercise[];
}

export async function fetchSets(): Promise<SetWithExercise[]> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await supabase
    .from("workout_sets")
    .select(
      "id, exercise_id, performed_on, set_number, weight_kg, reps, duration_min, notes, created_at, exercise:exercises(*)",
    )
    .eq("user_id", auth.user.id)
    .order("performed_on", { ascending: false })
    .order("set_number", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as SetWithExercise[];
}

export type DayExerciseOrder = {
  id: string;
  user_id: string;
  performed_on: string;
  exercise_id: string;
  position: number;
  created_at: string;
};

export async function fetchDayExerciseOrders(userId: string): Promise<DayExerciseOrder[]> {
  const { data, error } = await supabase
    .from("day_exercise_orders")
    .select("id, user_id, performed_on, exercise_id, position, created_at")
    .eq("user_id", userId)
    .order("position", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown) as DayExerciseOrder[];
}

export async function ensureDayExerciseOrder(
  userId: string,
  performedOn: string,
  exerciseId: string,
  position?: number,
) {
  const { data: existing } = await supabase
    .from("day_exercise_orders")
    .select("id")
    .eq("user_id", userId)
    .eq("performed_on", performedOn)
    .eq("exercise_id", exerciseId)
    .maybeSingle();
  if (existing) return;

  const { count } = await supabase
    .from("day_exercise_orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("performed_on", performedOn);
  const nextPosition = position ?? (count ?? 0);

  const { error } = await supabase.from("day_exercise_orders").insert({
    user_id: userId,
    performed_on: performedOn,
    exercise_id: exerciseId,
    position: nextPosition,
  } as any);
  if (error) throw error;
}

export async function updateDayExerciseOrder(
  userId: string,
  performedOn: string,
  exerciseIds: string[],
) {
  const validIds = exerciseIds.filter((id): id is string => !!id);
  if (!validIds.length) return;
  let position = 0;
  for (const exerciseId of validIds) {
    const { error: updErr } = await supabase
      .from("day_exercise_orders")
      .update({ position })
      .eq("user_id", userId)
      .eq("performed_on", performedOn)
      .eq("exercise_id", exerciseId);
    if (updErr) throw updErr;
    position += 1;
  }
}





async function requireUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Has d'iniciar sessió per modificar dades.");
  return data.user.id;
}

export type SetFields = { weight: boolean; reps: boolean; duration: boolean };

export const DEFAULT_FIELDS: SetFields = { weight: true, reps: true, duration: false };

export function fieldsForType(type?: ExerciseType | null): SetFields {
  switch (type) {
    case "cardio":
      return { weight: false, reps: false, duration: true };
    case "isometric":
      return { weight: false, reps: true, duration: true };
    default:
      return { ...DEFAULT_FIELDS };
  }
}

/** Camps a emplenar per a un exercici (amb fallback al tipus antic). */
export function fieldsForExercise(ex?: Partial<Exercise> | null): SetFields {
  if (ex && (ex.track_weight != null || ex.track_reps != null || ex.track_duration != null)) {
    const f = { weight: !!ex.track_weight, reps: !!ex.track_reps, duration: !!ex.track_duration };
    if (f.weight || f.reps || f.duration) return f;
  }
  return fieldsForType(ex?.exercise_type);
}

export function missingFieldsMessage(fields: SetFields): string {
  const names: string[] = [];
  if (fields.weight) names.push("pes");
  if (fields.reps) names.push("repeticions");
  if (fields.duration) names.push("durada (min)");
  return `Afegeix com a mínim ${names.join(" o ")}.`;
}

export function describeFields(f: SetFields): string {
  const n: string[] = [];
  if (f.weight) n.push("kg");
  if (f.reps) n.push("reps");
  if (f.duration) n.push("min");
  return n.join(" · ");
}

function fieldsToColumns(f: SetFields) {
  return { track_weight: f.weight, track_reps: f.reps, track_duration: f.duration };
}

export async function ensureExercise(
  name: string,
  category: string,
  fields: SetFields = DEFAULT_FIELDS,
): Promise<string> {
  const userId = await requireUserId();
  const clean = name.trim();
  const { data: existing } = await supabase
    .from("exercises")
    .select("id")
    .ilike("name", clean)
    .maybeSingle();
  if (existing) return (existing as { id: string }).id;
  const { data, error } = await supabase
    .from("exercises")
    .insert({ name: clean, category, ...fieldsToColumns(fields), user_id: userId } as any)
    .select("id")
    .single();
  if (error) throw error;
  return (data as { id: string }).id;
}

export type NewSetInput = {
  exerciseId: string;
  performedOn: string;
  sets: Array<{
    weight_kg: number | null;
    reps: number | null;
    duration_min: number | null;
  }>;
};

export async function addSets(input: NewSetInput) {
  const userId = await requireUserId();
  await ensureDayExerciseOrder(userId, input.performedOn, input.exerciseId);
  const rows = input.sets.map((s, i) => ({
    user_id: userId,
    exercise_id: input.exerciseId,
    performed_on: input.performedOn,
    set_number: i + 1,
    weight_kg: s.weight_kg,
    reps: s.reps,
    duration_min: s.duration_min,
  }));
  const { error } = await supabase.from("workout_sets").insert(rows);
  if (error) throw error;
}

export async function addSet(
  exerciseId: string,
  performedOn: string,
  setNumber: number,
  values: { weight_kg: number | null; reps: number | null; duration_min: number | null },
) {
  const userId = await requireUserId();
  await ensureDayExerciseOrder(userId, performedOn, exerciseId);
  const { error } = await supabase.from("workout_sets").insert({
    user_id: userId,
    exercise_id: exerciseId,
    performed_on: performedOn,
    set_number: setNumber,
    weight_kg: values.weight_kg,
    reps: values.reps,
    duration_min: values.duration_min,
  });
  if (error) throw error;
}


export async function createExercise(
  name: string,
  category: string,
  fields: SetFields = DEFAULT_FIELDS,
): Promise<string> {
  const userId = await requireUserId();
  const clean = name.trim();
  if (!clean) throw new Error("El nom no pot estar buit.");
  const { data: existing } = await supabase
    .from("exercises")
    .select("id")
    .ilike("name", clean)
    .maybeSingle();
  if (existing) throw new Error("Ja existeix un exercici amb aquest nom.");
  const { data, error } = await supabase
    .from("exercises")
    .insert({
      name: clean,
      category,
      ...fieldsToColumns(fields),
      user_id: userId,
    } as any)
    .select("id")
    .single();
  if (error) throw error;
  return (data as { id: string }).id;
}

export async function updateExerciseCategory(id: string, category: string) {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("exercises")
    .update({ category })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function updateExerciseFields(id: string, fields: SetFields) {
  if (!fields.weight && !fields.reps && !fields.duration)
    throw new Error("Activa com a mínim un paràmetre.");
  const userId = await requireUserId();
  const { error } = await supabase
    .from("exercises")
    .update(fieldsToColumns(fields) as any)
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function renameExercise(id: string, name: string) {
  const userId = await requireUserId();
  const clean = name.trim();
  if (!clean) throw new Error("El nom no pot estar buit.");
  const { data: existing } = await supabase
    .from("exercises")
    .select("id")
    .ilike("name", clean)
    .neq("id", id)
    .maybeSingle();
  if (existing) throw new Error("Ja existeix un exercici amb aquest nom.");
  const { error } = await supabase
    .from("exercises")
    .update({ name: clean })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function countSetsForExercise(id: string): Promise<number> {
  const userId = await requireUserId();
  const { count, error } = await supabase
    .from("workout_sets")
    .select("id", { count: "exact", head: true })
    .eq("exercise_id", id)
    .eq("user_id", userId);
  if (error) throw error;
  return count ?? 0;
}

export async function deleteExercise(id: string) {
  const userId = await requireUserId();
  const { error: setsError } = await supabase
    .from("workout_sets")
    .delete()
    .eq("exercise_id", id)
    .eq("user_id", userId);
  if (setsError) throw setsError;
  const { error } = await supabase
    .from("exercises")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteSet(id: string) {
  await requireUserId();
  const { error } = await supabase.from("workout_sets").delete().eq("id", id);
  if (error) throw error;
}

/** Esborra totes les sèries d'un exercici en un dia concret i la seva entrada d'ordre. */
export async function deleteExerciseSetsForDay(dateISO: string, exerciseId: string) {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("workout_sets")
    .delete()
    .eq("user_id", userId)
    .eq("performed_on", dateISO)
    .eq("exercise_id", exerciseId);
  if (error) throw error;
  const { error: orderError } = await supabase
    .from("day_exercise_orders")
    .delete()
    .eq("user_id", userId)
    .eq("performed_on", dateISO)
    .eq("exercise_id", exerciseId);
  if (orderError) throw orderError;
}

/** Esborra totes les sèries i ordres d'un dia sencer. */
export async function deleteDaySets(dateISO: string) {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("workout_sets")
    .delete()
    .eq("user_id", userId)
    .eq("performed_on", dateISO);
  if (error) throw error;
  const { error: orderError } = await supabase
    .from("day_exercise_orders")
    .delete()
    .eq("user_id", userId)
    .eq("performed_on", dateISO);
  if (orderError) throw orderError;
}

export async function updateSet(
  id: string,
  values: { weight_kg: number | null; reps: number | null; duration_min: number | null },
) {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("workout_sets")
    .update({
      weight_kg: values.weight_kg,
      reps: values.reps,
      duration_min: values.duration_min,
    })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

/** 1RM estimat (fórmula d'Epley) */
export function estimate1RM(weight: number | null, reps: number | null): number | null {
  if (!weight || !reps || reps < 1) return null;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export function setVolume(s: WorkoutSet): number {
  return (s.weight_kg ?? 0) * (s.reps ?? 0);
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function describeSet(s: WorkoutSet): string {
  const parts: string[] = [];
  const hasWeight = s.weight_kg != null && s.weight_kg > 0;
  if (hasWeight) parts.push(`${s.weight_kg} kg`);
  if (s.reps != null && s.reps > 0) parts.push(`${hasWeight ? "x " : ""}${s.reps} reps`);
  if (s.duration_min != null && s.duration_min > 0) parts.push(`${s.duration_min} min`);
  return parts.length ? parts.join(" ") : "—";
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export const CATEGORY_ACCENT: Record<string, string> = {
  Pit: "chart-1",
  Esquena: "chart-2",
  Cames: "chart-3",
  Espatlles: "chart-4",
  Braços: "chart-5",
  Core: "chart-2",
  Cardio: "chart-3",
};

export type Category = { id: string; name: string; position: number; icon?: string | null };

let iconColumnMissing = false;

export async function updateCategoryIcon(id: string, icon: string) {
  const { error } = await (supabase as any)
    .from("exercise_categories")
    .update({ icon })
    .eq("id", id);
  if (error) {
    if (error.code === "42703" || /icon/.test(error.message ?? ""))
      throw new Error("Cal executar l'script SQL per afegir la columna «icon».");
    throw error;
  }
}

export async function fetchCategories(): Promise<Category[]> {
  const userId = await requireUserId();
  const sel = async () => {
    const run = (cols: string) =>
      (supabase as any)
        .from("exercise_categories")
        .select(cols)
        .eq("user_id", userId)
        .order("position")
        .order("name");
    if (!iconColumnMissing) {
      const r = await run("id, name, position, icon");
      if (!r.error || r.error.code !== "42703") return r;
      iconColumnMissing = true;
    }
    return run("id, name, position");
  };
  const { data, error } = await sel();
  if (error) throw error;
  if (data && data.length) return data as Category[];
  // Primera càrrega: seed amb categories existents + per defecte
  const { data: ex } = await supabase.from("exercises").select("category").eq("user_id", userId);
  const names: string[] = [];
  for (const n of [...CATEGORIES, ...((ex ?? []) as { category: string }[]).map((e) => e.category)]) {
    if (n && !names.some((x) => x.toLowerCase() === n.toLowerCase())) names.push(n);
  }
  const { error: insErr } = await (supabase as any)
    .from("exercise_categories")
    .insert(names.map((name, position) => ({ name, position, user_id: userId })));
  if (insErr) throw insErr;
  const again = await sel();
  if (again.error) throw again.error;
  return (again.data ?? []) as Category[];
}

export async function createCategory(name: string, position: number) {
  const userId = await requireUserId();
  const clean = name.trim();
  if (!clean) throw new Error("El nom no pot estar buit.");
  const { data: existing } = await (supabase as any)
    .from("exercise_categories")
    .select("id")
    .eq("user_id", userId)
    .ilike("name", clean)
    .maybeSingle();
  if (existing) throw new Error("Ja existeix una categoria amb aquest nom.");
  const { error } = await (supabase as any)
    .from("exercise_categories")
    .insert({ name: clean, position, user_id: userId });
  if (error) throw error;
}

export async function deleteCategory(cat: Category, moveTo?: string) {
  const userId = await requireUserId();
  if (moveTo) {
    const { error } = await supabase
      .from("exercises")
      .update({ category: moveTo })
      .eq("category", cat.name)
      .eq("user_id", userId);
    if (error) throw error;
  }
  const { error } = await (supabase as any)
    .from("exercise_categories")
    .delete()
    .eq("id", cat.id)
    .eq("user_id", userId);
  if (error) throw error;
}
