import { supabase } from "@/integrations/supabase/app-client";

export const EXERCISE_TYPES = ["strength", "cardio", "isometric"] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export type Exercise = {
  id: string;
  name: string;
  category: string;
  exercise_type: ExerciseType;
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
    .select("id, name, category, exercise_type")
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
      "id, exercise_id, performed_on, set_number, weight_kg, reps, duration_min, notes, created_at, exercise:exercises(id, name, category, exercise_type)",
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
  if (!exerciseIds.length) return;
  const { error } = await supabase.rpc("update_day_exercise_orders", {
    p_user_id: userId,
    p_performed_on: performedOn,
    p_exercise_ids: exerciseIds,
  });
  if (error) {
    // Fallback si la funció RPC no existeix: actualització seqüencial
    for (let i = 0; i < exerciseIds.length; i++) {
      const { error: updErr } = await supabase
        .from("day_exercise_orders")
        .update({ position: i })
        .eq("user_id", userId)
        .eq("performed_on", performedOn)
        .eq("exercise_id", exerciseIds[i]);
      if (updErr) throw updErr;
    }
  }
}



async function requireUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Has d'iniciar sessió per modificar dades.");
  return data.user.id;
}

export type SetFields = { weight: boolean; reps: boolean; duration: boolean };

export function fieldsForType(type?: ExerciseType | null): SetFields {
  switch (type) {
    case "cardio":
      return { weight: false, reps: false, duration: true };
    case "isometric":
      return { weight: false, reps: true, duration: true };
    default:
      return { weight: true, reps: true, duration: false };
  }
}

export function missingFieldsMessage(type?: ExerciseType | null): string {
  switch (type) {
    case "cardio":
      return "Afegeix la durada (min).";
    case "isometric":
      return "Afegeix repeticions o durada (min).";
    default:
      return "Afegeix com a mínim pes o repeticions.";
  }
}

export async function ensureExercise(
  name: string,
  category: string,
  exerciseType: ExerciseType = "strength",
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
    .insert({ name: clean, category, exercise_type: exerciseType, user_id: userId } as any)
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
  exerciseType: ExerciseType = "strength",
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
      exercise_type: exerciseType,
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

export async function updateExerciseType(id: string, exerciseType: ExerciseType) {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("exercises")
    .update({ exercise_type: exerciseType } as any)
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
  if (s.weight_kg != null && s.weight_kg > 0) parts.push(`${s.weight_kg} kg`);
  if (s.reps != null && s.reps > 0) parts.push(`x ${s.reps} reps`);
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
