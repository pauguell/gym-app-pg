import { supabase } from "@/integrations/supabase/app-client";
import { ensureDayExerciseOrder } from "@/lib/gym";
import type { Exercise } from "@/lib/gym";


export type WorkoutPlanItem = {
  id: string;
  exercise_id: string;
  position: number;
  set_count: number;
  sets: PlanSet[];
  exercise: Exercise | null;
};

export type PlanSet = { weight_kg: number | null; reps: number | null; duration_min: number | null };
export const EMPTY_SET: PlanSet = { weight_kg: null, reps: null, duration_min: null };

function normalizeSets(raw: unknown, count: number): PlanSet[] {
  const arr = Array.isArray(raw) ? (raw as PlanSet[]) : [];
  if (arr.length) return arr.map((s) => ({ weight_kg: s?.weight_kg ?? null, reps: s?.reps ?? null, duration_min: s?.duration_min ?? null }));
  return Array.from({ length: Math.max(1, count) }, () => ({ ...EMPTY_SET }));
}

export type WorkoutPlan = {
  id: string;
  name: string;
  created_at: string;
  items: WorkoutPlanItem[];
};

export type PlanItemInput = { exercise_id: string; sets: PlanSet[] };

async function requireUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Has d'iniciar sessió per modificar dades.");
  return data.user.id;
}

export async function fetchWorkoutPlans(): Promise<WorkoutPlan[]> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await supabase
    .from("workout_plans")
    .select(
      "id, name, created_at, items:workout_plan_items(id, exercise_id, position, set_count, sets, exercise:exercises(*))",
    )
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as WorkoutPlan[]).map((p) => ({
    ...p,
    items: [...(p.items ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((it) => ({ ...it, sets: normalizeSets((it as any).sets, it.set_count) })),
  }));
}

async function replaceItems(planId: string, userId: string, items: PlanItemInput[]) {
  const { error: delError } = await supabase
    .from("workout_plan_items")
    .delete()
    .eq("plan_id", planId)
    .eq("user_id", userId);
  if (delError) throw delError;
  if (!items.length) return;
  const rows = items.map((it, i) => ({
    plan_id: planId,
    user_id: userId,
    exercise_id: it.exercise_id,
    position: i,
    set_count: Math.max(1, it.sets.length),
    sets: it.sets.length ? it.sets : [{ ...EMPTY_SET }],
  }));
  const { error } = await supabase.from("workout_plan_items").insert(rows as any);
  if (error) {
    if (/sets/.test(error.message))
      throw new Error("Falta la columna 'sets' a la base de dades. Executa l'script SQL.");
    throw error;
  }
}

export async function createWorkoutPlan(name: string, items: PlanItemInput[]) {
  const userId = await requireUserId();
  const clean = name.trim();
  if (!clean) throw new Error("El nom del workout no pot estar buit.");
  if (!items.length) throw new Error("Afegeix com a mínim un exercici.");
  const { data, error } = await supabase
    .from("workout_plans")
    .insert({ name: clean, user_id: userId })
    .select("id")
    .single();
  if (error) throw error;
  const planId = (data as { id: string }).id;
  await replaceItems(planId, userId, items);
  return planId;
}

export async function updateWorkoutPlan(id: string, name: string, items: PlanItemInput[]) {
  const userId = await requireUserId();
  const clean = name.trim();
  if (!clean) throw new Error("El nom del workout no pot estar buit.");
  if (!items.length) throw new Error("Afegeix com a mínim un exercici.");
  const { error } = await supabase
    .from("workout_plans")
    .update({ name: clean })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
  await replaceItems(id, userId, items);
}

export async function deleteWorkoutPlan(id: string) {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("workout_plans")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

/**
 * Crea al dia indicat les sèries buides previstes pel workout.
 * Una sola lectura dels ítems del pla + una sola inserció en bloc.
 * `existingSets` permet continuar la numeració de sèries sense consultes extra.
 */
export async function applyWorkoutPlan(
  planId: string,
  dateISO: string,
  existingSets: { exercise_id: string; set_number: number }[] = [],
) {
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from("workout_plan_items")
    .select("exercise_id, position, set_count, sets")
    .eq("plan_id", planId)
    .eq("user_id", userId)
    .order("position", { ascending: true });
  if (error) throw error;

  const items = ((data ?? []) as any[]).map((it) => ({
    exercise_id: it.exercise_id as string,
    position: it.position as number,
    sets: normalizeSets(it.sets, it.set_count),
  }));
  if (!items.length) throw new Error("Aquest workout no té exercicis.");

  const lastNumber = new Map<string, number>();
  for (const s of existingSets) {
    lastNumber.set(s.exercise_id, Math.max(lastNumber.get(s.exercise_id) ?? 0, s.set_number));
  }

  const rows = items.flatMap((item) => {
    const start = lastNumber.get(item.exercise_id) ?? 0;
    lastNumber.set(item.exercise_id, start + item.sets.length);
    return item.sets.map((s, i) => ({
      user_id: userId,
      exercise_id: item.exercise_id,
      performed_on: dateISO,
      set_number: start + i + 1,
      weight_kg: s.weight_kg,
      reps: s.reps,
      duration_min: s.duration_min,
    }));
  });

  const { error: insertError } = await supabase.from("workout_sets").insert(rows);
  if (insertError) throw insertError;

  // Assegura l'ordre dels exercicis importats al calendari (al final del dia).
  const { count } = await supabase
    .from("day_exercise_orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("performed_on", dateISO);
  const basePosition = (count ?? 0);
  for (const item of items) {
    await ensureDayExerciseOrder(userId, dateISO, item.exercise_id, basePosition + item.position);
  }
}

