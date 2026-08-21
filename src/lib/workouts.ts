import { supabase } from "@/integrations/supabase/app-client";
import { addSets, type Exercise } from "@/lib/gym";

export type WorkoutPlanItem = {
  id: string;
  exercise_id: string;
  position: number;
  set_count: number;
  exercise: Exercise | null;
};

export type WorkoutPlan = {
  id: string;
  name: string;
  created_at: string;
  items: WorkoutPlanItem[];
};

export type PlanItemInput = { exercise_id: string; set_count: number };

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
      "id, name, created_at, items:workout_plan_items(id, exercise_id, position, set_count, exercise:exercises(id, name, category, exercise_type))",
    )
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as WorkoutPlan[]).map((p) => ({
    ...p,
    items: [...(p.items ?? [])].sort((a, b) => a.position - b.position),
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
    set_count: Math.max(1, it.set_count),
  }));
  const { error } = await supabase.from("workout_plan_items").insert(rows);
  if (error) throw error;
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

/** Crea al dia indicat les sèries buides previstes pel workout */
export async function applyWorkoutPlan(planId: string, dateISO: string) {
  const plans = await fetchWorkoutPlans();
  const plan = plans.find((p) => p.id === planId);
  if (!plan) throw new Error("Workout no trobat.");
  for (const item of plan.items) {
    const count = Math.max(1, item.set_count);
    await addSets({
      exerciseId: item.exercise_id,
      performedOn: dateISO,
      sets: Array.from({ length: count }, () => ({
        weight_kg: null,
        reps: null,
        duration_min: null,
      })),
    });
  }
}
