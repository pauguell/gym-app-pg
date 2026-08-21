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
import type { Exercise } from "@/lib/gym";
import {
  createWorkoutPlan,
  deleteWorkoutPlan,
  fetchWorkoutPlans,
  updateWorkoutPlan,
  type WorkoutPlan,
} from "@/lib/workouts";

type DraftItem = { exercise_id: string; name: string; category: string; set_count: number };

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
        set_count: it.set_count,
      })),
    );
    setPending(null);
    setEditing({ id: plan.id });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = items.map((it) => ({
        exercise_id: it.exercise_id,
        set_count: it.set_count,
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

  const clamp = (n: number) => Math.max(1, Math.min(20, n));

  // Selecció única: només un exercici "pendent" a la vegada.
  const pickExercise = (e: Exercise) => {
    setPending((prev) =>
      prev && prev.exercise_id === e.id
        ? null
        : { exercise_id: e.id, name: e.name, category: e.category, set_count: 3 },
    );
  };

  const addPending = () => {
    if (!pending) return;
    setItems((prev) =>
      prev.some((it) => it.exercise_id === pending.exercise_id) ? prev : [...prev, pending],
    );
    setPending(null);
  };

  const changeCount = (id: string, delta: number) =>
    setItems((prev) =>
      prev.map((it) =>
        it.exercise_id === id ? { ...it, set_count: clamp(it.set_count + delta) } : it,
      ),
    );

  const setCount = (id: string, value: string) =>
    setItems((prev) =>
      prev.map((it) =>
        it.exercise_id === id
          ? { ...it, set_count: value === "" ? 1 : clamp(Number(value) || 1) }
          : it,
      ),
    );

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
                      className="flex items-center justify-between gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-sm"
                    >
                      <span className="font-medium">{it.exercise?.name ?? "—"}</span>
                      <Badge variant="outline">
                        {it.set_count} sèri{it.set_count === 1 ? "e" : "es"}
                      </Badge>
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
                <div className="flex items-center gap-1">
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Menys sèries"
                    onClick={() =>
                      setPending((p) => (p ? { ...p, set_count: clamp(p.set_count - 1) } : p))
                    }
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <Input
                    className="h-8 w-14 text-center"
                    inputMode="numeric"
                    value={pending.set_count}
                    aria-label="Sèries previstes"
                    onChange={(e) =>
                      setPending((p) =>
                        p
                          ? {
                              ...p,
                              set_count:
                                e.target.value === "" ? 1 : clamp(Number(e.target.value) || 1),
                            }
                          : p,
                      )
                    }
                  />
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Més sèries"
                    onClick={() =>
                      setPending((p) => (p ? { ...p, set_count: clamp(p.set_count + 1) } : p))
                    }
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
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
                      <div className="flex items-center gap-1">
                        <Button
                          variant="secondary"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Menys sèries a ${it.name}`}
                          onClick={() => changeCount(it.exercise_id, -1)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Input
                          className="h-8 w-14 text-center"
                          inputMode="numeric"
                          value={it.set_count}
                          onChange={(e) => setCount(it.exercise_id, e.target.value)}
                          aria-label={`Sèries de ${it.name}`}
                        />
                        <Button
                          variant="secondary"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Més sèries a ${it.name}`}
                          onClick={() => changeCount(it.exercise_id, 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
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
