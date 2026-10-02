import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  Minus,
  Pencil,
  Plus,
  PlusCircle,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ExerciseFilter } from "@/components/gym/ExerciseFilter";
import { describeSet, fieldsForExercise, type Exercise, type SetFields } from "@/lib/gym";
import {
  createWorkoutPlan,
  deleteWorkoutPlan,
  fetchWorkoutPlans,
  updateWorkoutPlan,
  EMPTY_SET,
  type PlanSet,
  type WorkoutPlan,
} from "@/lib/workouts";

type DraftItem = {
  exercise_id: string;
  name: string;
  category: string;
  fields: SetFields;
  sets: PlanSet[];
};

const num = (v: string): number | null => {
  if (v.trim() === "") return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

function SetsEditor({
  item,
  onChange,
}: {
  item: DraftItem;
  onChange: (sets: PlanSet[]) => void;
}) {
  const { fields, sets } = item;
  const update = (i: number, key: keyof PlanSet, v: string) =>
    onChange(sets.map((s, j) => (j === i ? { ...s, [key]: num(v) } : s)));
  const cols: { key: keyof PlanSet; label: string; show: boolean }[] = [
    { key: "weight_kg", label: "Pes (kg)", show: fields.weight },
    { key: "reps", label: "Reps", show: fields.reps },
    { key: "duration_min", label: "Temps (min)", show: fields.duration },
  ];
  return (
    <div className="w-full space-y-2">
      {sets.map((s, i) => (
        <div key={i} className="flex items-end gap-2">
          <span className="w-6 pb-2 text-xs text-muted-foreground">#{i + 1}</span>
          {cols
            .filter((c) => c.show)
            .map((c) => (
              <div key={c.key} className="min-w-0 flex-1 space-y-1">
                {i === 0 && <Label className="text-[11px] text-muted-foreground">{c.label}</Label>}
                <Input
                  className="h-9"
                  inputMode="decimal"
                  placeholder="—"
                  value={s[c.key] ?? ""}
                  onChange={(e) => update(i, c.key, e.target.value)}
                  aria-label={`${c.label} sèrie ${i + 1}`}
                />
              </div>
            ))}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label={`Eliminar sèrie ${i + 1}`}
            disabled={sets.length <= 1}
            onClick={() => onChange(sets.filter((_, j) => j !== i))}
          >
            <Minus className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button
        variant="secondary"
        size="sm"
        disabled={sets.length >= 20}
        onClick={() => onChange([...sets, { ...(sets[sets.length - 1] ?? EMPTY_SET) }])}
      >
        <Plus className="mr-1 h-4 w-4" /> Sèrie
      </Button>
    </div>
  );
}

export function WorkoutBuilder({ exercises }: { exercises: Exercise[] }) {
  const qc = useQueryClient();
  const plansQuery = useQuery({ queryKey: ["workout-plans"], queryFn: fetchWorkoutPlans });

  const [editing, setEditing] = useState<null | { id: string | null }>(null);
  const [name, setName] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [pending, setPending] = useState<DraftItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutPlan | null>(null);

  const closeForm = () => {
    setEditing(null);
    setName("");
    setItems([]);
    setPending(null);
  };

  const startNew = () => {
    setName("");
    setItems([]);
    setPending(null);
    setEditing({ id: null });
  };

  const startEdit = (plan: WorkoutPlan) => {
    setName(plan.name);
    setItems(
      plan.items.map((it) => ({
        exercise_id: it.exercise_id,
        name: it.exercise?.name ?? "—",
        category: it.exercise?.category ?? "—",
        fields: fieldsForExercise(it.exercise),
        sets: (it.sets?.length ? it.sets : Array.from({ length: Math.max(1, it.set_count ?? 1) }, () => ({ ...EMPTY_SET }))).map((x) => ({ ...x })),
      })),
    );
    setPending(null);
    setEditing({ id: plan.id });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = items.map((it) => ({
        exercise_id: it.exercise_id,
        sets: it.sets,
      }));
      if (editing?.id) await updateWorkoutPlan(editing.id, name, payload);
      else await createWorkoutPlan(name, payload);
    },
    onSuccess: () => {
      toast.success(editing?.id ? "Workout actualitzat" : "Workout creat");
      qc.invalidateQueries({ queryKey: ["workout-plans"] });
      closeForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteWorkoutPlan(id),
    onSuccess: () => {
      toast.success("Workout eliminat");
      qc.invalidateQueries({ queryKey: ["workout-plans"] });
      setDeleteTarget(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Selecció única: només un exercici "pendent" a la vegada.
  const pickExercise = (e: Exercise) => {
    setPending((prev) =>
      prev && prev.exercise_id === e.id
        ? null
        : {
            exercise_id: e.id,
            name: e.name,
            category: e.category,
            fields: fieldsForExercise(e),
            sets: [{ ...EMPTY_SET }],
          },
    );
  };

  const addPending = () => {
    if (!pending) return;
    setItems((prev) =>
      prev.some((it) => it.exercise_id === pending.exercise_id) ? prev : [...prev, pending],
    );
    setPending(null);
  };

  const setItemSets = (id: string, sets: PlanSet[]) =>
    setItems((prev) => prev.map((it) => (it.exercise_id === id ? { ...it, sets } : it)));

  const move = (index: number, delta: number) =>
    setItems((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      const a = next[index]!;
      next[index] = next[target]!;
      next[target] = a;
      return next;
    });

  const plans = plansQuery.data ?? [];

  return (
    <div className="space-y-6">
      {plansQuery.isLoading ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : plans.length === 0 ? (
        <Card className="panel">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center text-muted-foreground">
            <ClipboardList className="h-10 w-10" />
            <p className="text-sm">Encara no tens cap workout creat.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {plans.map((plan) => (
            <Card key={plan.id} className="panel">
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                <CardTitle className="text-xl leading-tight">{plan.name}</CardTitle>
                <div className="flex shrink-0 items-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={`Editar ${plan.name}`}
                    onClick={() => startEdit(plan)}
                  >
                    <Pencil className="h-4 w-4 text-primary" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={`Eliminar ${plan.name}`}
                    onClick={() => setDeleteTarget(plan)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {plan.items.map((it) => (
                    <li
                      key={it.id}
                      className="space-y-1 rounded-lg bg-secondary/60 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{it.exercise?.name ?? "—"}</span>
                        <Badge variant="outline">
                          {(it.sets?.length ?? it.set_count)} sèri{(it.sets?.length ?? it.set_count) === 1 ? "e" : "es"}
                        </Badge>
                      </div>
                      {it.sets?.some((x) => x.weight_kg || x.reps || x.duration_min) && (
                        <p className="text-xs text-muted-foreground">
                          {it.sets.map((x) => describeSet(x as any)).join(" · ")}
                        </p>
                      )}
                    </li>
                  ))}
                  {plan.items.length === 0 && (
                    <li className="text-sm text-muted-foreground">Sense exercicis.</li>
                  )}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {editing ? (
        <Card className="panel">
          <CardHeader className="pb-2">
            <CardTitle className="text-2xl">
              {editing.id ? "Editar workout" : "Nou workout"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-1">
              <Label className="text-xs">Nom del workout</Label>
              <Input
                value={name}
                placeholder="p. ex. Push A"
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <ExerciseFilter
              exercises={exercises}
              onPick={pickExercise}
              selectedIds={pending ? [pending.exercise_id] : []}
              title="Tria un exercici"
            />

            {pending && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/50 bg-primary/5 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{pending.name}</p>
                  <p className="text-xs text-muted-foreground">{pending.category}</p>
                </div>
                <SetsEditor
                  item={pending}
                  onChange={(sets) => setPending((p) => (p ? { ...p, sets } : p))}
                />
                <Button onClick={addPending}>
                  <Save className="mr-2 h-4 w-4" /> Afegir al workout
                </Button>
              </div>
            )}


            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Exercicis del workout</p>
              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Clica un exercici del filtre per afegir-lo.
                </p>
              ) : (
                <ul className="space-y-2">
                  {items.map((it, i) => (
                    <li
                      key={it.exercise_id}
                      className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background/40 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{it.name}</p>
                        <p className="text-xs text-muted-foreground">{it.category}</p>
                      </div>
                      <div className="flex items-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Pujar ${it.name}`}
                          disabled={i === 0}
                          onClick={() => move(i, -1)}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Baixar ${it.name}`}
                          disabled={i === items.length - 1}
                          onClick={() => move(i, 1)}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Treure ${it.name}`}
                          onClick={() =>
                            setItems((prev) =>
                              prev.filter((x) => x.exercise_id !== it.exercise_id),
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                      <SetsEditor item={it} onChange={(sets) => setItemSets(it.exercise_id, sets)} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                className="flex-1"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                <Save className="mr-2 h-4 w-4" /> Guardar workout
              </Button>
              <Button variant="ghost" onClick={closeForm}>
                <X className="mr-2 h-4 w-4" /> Cancel·lar
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Button className="w-full" size="lg" onClick={startNew}>
          <PlusCircle className="mr-2 h-4 w-4" /> Nou workout
        </Button>
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar workout</AlertDialogTitle>
            <AlertDialogDescription>
              S'eliminarà el workout «{deleteTarget?.name}». Els registres del calendari no es
              modifiquen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel·lar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
