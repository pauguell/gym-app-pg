import { useEffect, useMemo, useState } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Moon, Dumbbell, Trash2, PlusCircle, X, Copy, Save, Activity, CalendarDays, Pencil, ClipboardList, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";


import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { LogForm } from "@/components/gym/LogForm";
import { useCategoryIcon } from "@/components/gym/category-icons";
import { applyWorkoutPlan, fetchWorkoutPlans } from "@/lib/workouts";
import {
  addSet,
  deleteSet,
  deleteExerciseSetsForDay,
  deleteDaySets,
  updateSet,
  describeSet,
  fieldsForExercise,
  missingFieldsMessage,
  formatDate,
  setVolume,
  toISODate,
  updateDayExerciseOrder,
  ensureDayExerciseOrder,
  type Exercise,
  type SetWithExercise,
  type DayExerciseOrder,
} from "@/lib/gym";
import { useAuth } from "@/hooks/useAuth";


type Row = { weight: string; reps: string; duration: string };

const emptyRow: Row = { weight: "", reps: "", duration: "" };

const WEEKDAYS = ["Dl", "Dt", "Dc", "Dj", "Dv", "Ds", "Dg"];
const MONTHS = [
  "Gener",
  "Febrer",
  "Març",
  "Abril",
  "Maig",
  "Juny",
  "Juliol",
  "Agost",
  "Setembre",
  "Octubre",
  "Novembre",
  "Desembre",
];

function DayExerciseCard({
  name,
  list,
  performedOn,
  onChanged,
  onDelete,
  onDeleteExercise,
  index,
  total,
  onMove,
}: {
  name: string;
  list: SetWithExercise[];
  performedOn: string;
  onChanged: () => void;
  onDelete: (id: string) => void;
  onDeleteExercise: (exerciseId: string) => void;
  index: number;
  total: number;
  onMove: (direction: "up" | "down") => void;
}) {

  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [row, setRow] = useState<Row>({ ...emptyRow });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRow, setEditRow] = useState<Row>({ ...emptyRow });

  const last = list[list.length - 1];
  const exerciseId = last?.exercise_id ?? "";
  const nextNumber = Math.max(...list.map((s) => s.set_number), 0) + 1;
  const fields = fieldsForExercise(list[0]?.exercise);
  const categoryName = list[0]?.exercise?.category ?? "";
  const iconFor = useCategoryIcon();
  const CategoryIcon = iconFor(categoryName);

  const repeatMutation = useMutation({
    mutationFn: () =>
      addSet(exerciseId, performedOn, nextNumber, {
        weight_kg: fields.weight ? last?.weight_kg ?? null : null,
        reps: fields.reps ? last?.reps ?? null : null,
        duration_min: fields.duration ? last?.duration_min ?? null : null,
      }),
    onSuccess: () => {
      toast.success("Sèrie repetida afegida");
      queryClient.invalidateQueries();
      onChanged();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addMutation = useMutation({
    mutationFn: () => {
      const parsed = {
        weight_kg: fields.weight && row.weight !== "" ? Number(row.weight) : null,
        reps: fields.reps && row.reps !== "" ? Number(row.reps) : null,
        duration_min: fields.duration && row.duration !== "" ? Number(row.duration) : null,
      };
      if (parsed.weight_kg === null && parsed.reps === null && parsed.duration_min === null) {
        throw new Error(missingFieldsMessage(fields));
      }
      return addSet(exerciseId, performedOn, nextNumber, parsed);
    },
    onSuccess: () => {
      toast.success("Sèrie afegida");
      setRow({ ...emptyRow });
      setShowForm(false);
      queryClient.invalidateQueries();
      onChanged();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (id: string) => {
      const parsed = {
        weight_kg: fields.weight && editRow.weight !== "" ? Number(editRow.weight) : null,
        reps: fields.reps && editRow.reps !== "" ? Number(editRow.reps) : null,
        duration_min: fields.duration && editRow.duration !== "" ? Number(editRow.duration) : null,
      };
      if (parsed.weight_kg === null && parsed.reps === null && parsed.duration_min === null) {
        throw new Error(missingFieldsMessage(fields));
      }
      await updateSet(id, parsed);
    },
    onSuccess: () => {
      toast.success("Sèrie actualitzada");
      setEditingId(null);
      setEditRow({ ...emptyRow });
      queryClient.invalidateQueries();
      onChanged();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openForm = () => {
    setRow({
      weight: last?.weight_kg?.toString() ?? "",
      reps: last?.reps?.toString() ?? "",
      duration: last?.duration_min?.toString() ?? "",
    });
    setShowForm(true);
  };

  const startEdit = (s: SetWithExercise) => {
    setEditingId(s.id);
    setEditRow({
      weight: s.weight_kg?.toString() ?? "",
      reps: s.reps?.toString() ?? "",
      duration: s.duration_min?.toString() ?? "",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditRow({ ...emptyRow });
  };

  return (
    <li className="rounded-xl border border-border bg-background/40 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="font-semibold">{name}</p>
        <div className="flex flex-wrap items-center justify-end gap-1">
          {categoryName ? (
            <span className="flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-background/60 px-2 py-1 text-xs font-medium text-muted-foreground">
              <CategoryIcon className="h-4 w-4 text-primary" />
              {categoryName}
            </span>
          ) : null}
          <div className="flex shrink-0 items-center rounded-md border border-border bg-background/60">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-none rounded-l-md"
              aria-label={`Pujar ${name}`}
              disabled={index === 0}
              onClick={() => onMove("up")}
            >
              <ArrowUp className="h-4 w-4 text-primary" />
            </Button>
            <div className="h-4 w-px bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-none rounded-r-md"
              aria-label={`Baixar ${name}`}
              disabled={index === total - 1}
              onClick={() => onMove("down")}
            >
              <ArrowDown className="h-4 w-4 text-primary" />
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0"
            aria-label={`Eliminar ${name} del dia`}
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
        <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Eliminar «{name}»?</AlertDialogTitle>
              <AlertDialogDescription>
                S'esborraran totes les sèries d'aquest exercici d'aquest dia. Aquesta
                acció no es pot desfer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel·lar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => onDeleteExercise(exerciseId)}
              >
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>


      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((s) =>
          editingId === s.id ? (
            <div
              key={s.id}
              className="col-span-full grid gap-3 rounded-lg border border-border bg-background/60 p-3 sm:col-span-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Editant sèrie {s.set_number}</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {fields.weight && (
                  <div className="space-y-1">
                    <Label className="text-xs">Pes (kg)</Label>
                    <Input
                      inputMode="decimal"
                      placeholder="kg"
                      value={editRow.weight}
                      onChange={(e) => setEditRow((r) => ({ ...r, weight: e.target.value }))}
                    />
                  </div>
                )}
                {fields.reps && (
                  <div className="space-y-1">
                    <Label className="text-xs">Reps</Label>
                    <Input
                      inputMode="numeric"
                      placeholder="reps"
                      value={editRow.reps}
                      onChange={(e) => setEditRow((r) => ({ ...r, reps: e.target.value }))}
                    />
                  </div>
                )}
                {fields.duration && (
                  <div className="space-y-1">
                    <Label className="text-xs">Durada (min)</Label>
                    <Input
                      inputMode="decimal"
                      placeholder="min"
                      value={editRow.duration}
                      onChange={(e) => setEditRow((r) => ({ ...r, duration: e.target.value }))}
                    />
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  size="sm"
                  disabled={updateMutation.isPending}
                  onClick={() => updateMutation.mutate(s.id)}
                >
                  <Save className="mr-2 h-4 w-4" />
                  Guardar
                </Button>
                <Button variant="ghost" size="sm" onClick={cancelEdit}>
                  Cancel·lar
                </Button>
              </div>
            </div>
          ) : (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-sm"
            >
              <span className="text-muted-foreground">Sèrie {s.set_number}</span>
              <span className="ml-auto font-medium">{describeSet(s)}</span>
              <div className="flex shrink-0 items-center">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label={`Editar sèrie ${s.set_number} de ${name}`}
                  onClick={() => startEdit(s)}
                >
                  <Pencil className="h-4 w-4 text-primary" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label={`Eliminar sèrie ${s.set_number} de ${name}`}
                  onClick={() => onDelete(s.id)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ),
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          variant="default"
          size="sm"
          className="w-full"
          aria-label={`Afegir sèrie a ${name}`}
          onClick={openForm}
        >
          <PlusCircle className="mr-2 h-4 w-4" />
          + Sèrie
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          aria-label={`Repetir última sèrie de ${name}`}
          disabled={repeatMutation.isPending}
          onClick={() => repeatMutation.mutate()}
        >
          <Copy className="mr-2 h-4 w-4" />
          Repetir
        </Button>
      </div>

      {showForm && (
        <div className="mt-3 grid gap-3 rounded-lg border border-border bg-background/60 p-3">
          <div className="grid gap-2 sm:grid-cols-3">
            {fields.weight && (
              <div className="space-y-1">
                <Label className="text-xs">Pes (kg)</Label>
                <Input
                  inputMode="decimal"
                  placeholder="kg"
                  value={row.weight}
                  onChange={(e) => setRow((r) => ({ ...r, weight: e.target.value }))}
                />
              </div>
            )}
            {fields.reps && (
              <div className="space-y-1">
                <Label className="text-xs">Reps</Label>
                <Input
                  inputMode="numeric"
                  placeholder="reps"
                  value={row.reps}
                  onChange={(e) => setRow((r) => ({ ...r, reps: e.target.value }))}
                />
              </div>
            )}
            {fields.duration && (
              <div className="space-y-1">
                <Label className="text-xs">Durada (min)</Label>
                <Input
                  inputMode="decimal"
                  placeholder="min"
                  value={row.duration}
                  onChange={(e) => setRow((r) => ({ ...r, duration: e.target.value }))}
                />
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              className="flex-1"
              size="sm"
              disabled={addMutation.isPending}
              onClick={() => addMutation.mutate()}
            >
              <Save className="mr-2 h-4 w-4" />
              Guardar
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
              Cancel·lar
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

export function CalendarView({
  sets,
  exercises,
  dayOrders,
}: {
  sets: SetWithExercise[];
  exercises: Exercise[];
  dayOrders: DayExerciseOrder[];
}) {
  const { user } = useAuth();
  const today = new Date();
  const queryClient = useQueryClient();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<string>(toISODate(today));
  const [showForm, setShowForm] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const removeMutation = useMutation({
    mutationFn: deleteSet,
    onSuccess: () => {
      toast.success("Registre eliminat");
      queryClient.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeExerciseMutation = useMutation({
    mutationFn: (exerciseId: string) => deleteExerciseSetsForDay(selected, exerciseId),
    onSuccess: () => {
      toast.success("Exercici eliminat del dia");
      queryClient.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeDayMutation = useMutation({
    mutationFn: () => deleteDaySets(selected),
    onSuccess: () => {
      toast.success("Entrenament del dia eliminat");
      queryClient.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [confirmDayDelete, setConfirmDayDelete] = useState(false);

  const reorderMutation = useMutation({
    mutationFn: async ({ exerciseIds }: { exerciseIds: string[] }) => {
      if (!user) throw new Error("Has d'iniciar sessió.");
      await updateDayExerciseOrder(user.id, selected, exerciseIds);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["day-orders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });


  const plansQuery = useQuery({
    queryKey: ["workout-plans"],
    queryFn: fetchWorkoutPlans,
    staleTime: 5 * 60 * 1000,
  });

  const importMutation = useMutation({
    mutationFn: (planId: string) =>
      applyWorkoutPlan(
        planId,
        selected,
        sets
          .filter((s) => s.performed_on === selected)
          .map((s) => ({ exercise_id: s.exercise_id, set_number: s.set_number })),
      ),
    onSuccess: () => {
      toast.success("Workout importat al dia seleccionat");
      setImportOpen(false);
      queryClient.invalidateQueries({ queryKey: ["sets"] });
      queryClient.invalidateQueries({ queryKey: ["day-orders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });




  const byDate = useMemo(() => {
    const map = new Map<string, SetWithExercise[]>();
    for (const s of sets) {
      const list = map.get(s.performed_on) ?? [];
      list.push(s);
      map.set(s.performed_on, list);
    }
    return map;
  }, [sets]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthSets = useMemo(
    () => sets.filter((s) => s.performed_on.startsWith(monthPrefix)),
    [sets, monthPrefix]
  );
  const monthDays = useMemo(() => new Set(monthSets.map((s) => s.performed_on)).size, [monthSets]);
  const monthExercises = useMemo(() => new Set(monthSets.map((s) => s.exercise_id)).size, [monthSets]);
  const monthSeries = monthSets.length;

  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7; // dilluns primer
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<string | null> = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => toISODate(new Date(year, month, i + 1))),
  ];

  const dayySets = byDate.get(selected) ?? [];

  const orderForDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of dayOrders.filter((o) => o.performed_on === selected)) {
      map.set(o.exercise_id, o.position);
    }
    return map;
  }, [dayOrders, selected]);

  const grouped = useMemo(() => {
    const map = new Map<string, SetWithExercise[]>();
    for (const s of dayySets) {
      const key = s.exercise_id;
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    const groups = [...map.entries()].map(([exerciseId, list]) => {
      const sortedList = [...list].sort((a, b) => a.set_number - b.set_number);
      const firstCreated = sortedList[0]?.created_at ?? "";
      const name = sortedList[0]?.exercise?.name ?? "—";
      const position = orderForDay.get(exerciseId) ?? Infinity;
      return { exerciseId, name, list: sortedList, firstCreated, position };
    });
    groups.sort((a, b) => {
      if (a.position !== b.position) return a.position - b.position;
      return a.firstCreated.localeCompare(b.firstCreated);
    });
    return groups.map((g) => [g.name, g.list] as [string, SetWithExercise[]]);
  }, [dayySets, orderForDay]);

  // Inicialitza l'ordre per a exercicis antics que encara no en tinguin.
  useEffect(() => {
    if (!user || !dayySets.length) return;
    const existing = new Set(orderForDay.keys());
    const missing = dayySets
      .map((s) => s.exercise_id)
      .filter((id, i, arr) => !existing.has(id) && arr.indexOf(id) === i);
    if (!missing.length) return;
    const base = Math.max(0, ...orderForDay.values()) + 1;
    Promise.all(
      missing.map((exerciseId, i) =>
        ensureDayExerciseOrder(user.id, selected, exerciseId, base + i),
      ),
    )
      .then(() => queryClient.invalidateQueries({ queryKey: ["day-orders"] }))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, user?.id, dayySets.length]);

  const dayVolume = dayySets.reduce((acc, s) => acc + setVolume(s), 0);

  const dayMinutes = dayySets.reduce((acc, s) => acc + (s.duration_min ?? 0), 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="panel">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-2xl">
            {MONTHS[month]} {year}
          </CardTitle>
          <div className="flex gap-1">
            <Button
              variant="secondary"
              size="icon"
              aria-label="Mes anterior"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Mes següent"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-background/40 p-2 text-center">
              <CalendarDays className="mb-1 h-4 w-4 text-primary" />
              <p className="font-display text-xl leading-none">{monthDays}</p>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Dies entrenats</p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-background/40 p-2 text-center">
              <Dumbbell className="mb-1 h-4 w-4 text-primary" />
              <p className="font-display text-xl leading-none">{monthExercises}</p>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Exercicis totals</p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-background/40 p-2 text-center">
              <Activity className="mb-1 h-4 w-4 text-primary" />
              <p className="font-display text-xl leading-none">{monthSeries}</p>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Sèries totals</p>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs uppercase text-muted-foreground">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-2">
            {cells.map((iso, i) => {
              if (!iso) return <span key={`e${i}`} />;
              const count = byDate.get(iso)?.length ?? 0;
              const isSelected = iso === selected;
              const isToday = iso === toISODate(today);
              return (
                <button
                  key={iso}
                  onClick={() => setSelected(iso)}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition-colors ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : count > 0
                        ? "border-primary/40 bg-primary/10 text-foreground hover:bg-primary/20"
                        : "border-border bg-background/40 text-muted-foreground hover:bg-secondary"
                  } ${isToday && !isSelected ? "ring-1 ring-primary/60" : ""}`}
                >
                  <span className="font-semibold">{Number(iso.slice(-2))}</span>
                  {count > 0 && (
                    <span
                      className={`mt-1 h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-primary-foreground" : "bg-primary"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary" /> Dia amb entrenament
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full border border-border" /> Descans
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="panel">
        <CardHeader>
          <CardTitle className="text-2xl">{formatDate(selected)}</CardTitle>
          {dayySets.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{dayySets.length} sèries</Badge>
              {dayVolume > 0 && <Badge variant="secondary">{dayVolume.toFixed(0)} kg volum</Badge>}
              {dayMinutes > 0 && <Badge variant="secondary">{dayMinutes} min</Badge>}
            </div>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-5">
          {dayySets.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center text-muted-foreground">
              <Moon className="h-10 w-10" />
              <p className="text-sm">Dia de descans (cap entrenament registrat).</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {grouped.map(([name, list], index) => {
                const exerciseIds = grouped
                  .map(([_, itemList]) => itemList[0]?.exercise_id)
                  .filter((id): id is string => !!id);
                const handleMove = (direction: "up" | "down") => {
                  const newIds = [...exerciseIds];
                  const targetIndex = direction === "up" ? index - 1 : index + 1;
                  if (targetIndex < 0 || targetIndex >= newIds.length) return;
                  const temp = newIds[index]!;
                  newIds[index] = newIds[targetIndex]!;
                  newIds[targetIndex] = temp;
                  reorderMutation.mutate({ exerciseIds: newIds });
                };
                return (
                  <DayExerciseCard
                    key={list[0]?.exercise_id ?? name}
                    name={name}
                    list={list}
                    performedOn={selected}
                    onChanged={() => {}}
                    onDelete={(id) => removeMutation.mutate(id)}
                    onDeleteExercise={(exerciseId) => removeExerciseMutation.mutate(exerciseId)}
                    index={index}
                    total={grouped.length}
                    onMove={handleMove}
                  />
                );
              })}

            </ul>

          )}

          {dayySets.length > 0 && (
            <>
              <Button
                variant="outline"
                className="w-full border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={removeDayMutation.isPending}
                onClick={() => setConfirmDayDelete(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Esborrar entrenament del dia
              </Button>
              <AlertDialog open={confirmDayDelete} onOpenChange={setConfirmDayDelete}>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Eliminar l'entrenament del {formatDate(selected)}?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      S'esborraran totes les sèries de tots els exercicis d'aquest dia.
                      Aquesta acció no es pot desfer.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel·lar</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => removeDayMutation.mutate()}
                    >
                      Eliminar tot
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}

          {showForm ? (
            <div className="space-y-3">
              <LogForm
                exercises={exercises}
                sets={sets}
                fixedDate={selected}
                onDone={() => setShowForm(false)}
              />
              <Button variant="ghost" className="w-full" onClick={() => setShowForm(false)}>
                <X className="mr-2 h-4 w-4" /> Cancel·lar
              </Button>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              <Button className="w-full" size="lg" onClick={() => setShowForm(true)}>
                <PlusCircle className="mr-2 h-4 w-4" /> Registrar exercici / sèries
              </Button>
              <Button
                variant="secondary"
                className="w-full"
                size="lg"
                onClick={() => setImportOpen(true)}
              >
                <ClipboardList className="mr-2 h-4 w-4" /> Importar workout
              </Button>
            </div>
          )}

          <Dialog open={importOpen} onOpenChange={setImportOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Importar workout</DialogTitle>
                <DialogDescription>
                  Es crearan les sèries previstes (buides) al dia {formatDate(selected)}.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                {plansQuery.isLoading ? (
                  <p className="text-sm text-muted-foreground">Carregant workouts…</p>
                ) : (plansQuery.data ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Encara no tens cap workout creat. Crea'n un a la pestanya Exercicis →
                    Workouts.
                  </p>
                ) : (
                  (plansQuery.data ?? []).map((plan) => (
                    <button
                      key={plan.id}
                      type="button"
                      disabled={importMutation.isPending}
                      onClick={() => importMutation.mutate(plan.id)}
                      className="w-full rounded-lg border border-border/60 p-3 text-left transition-colors hover:border-primary/60 hover:bg-primary/10"
                    >
                      <p className="font-medium">{plan.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {plan.items.length} exercici{plan.items.length === 1 ? "" : "s"} ·{" "}
                        {plan.items.reduce((acc, it) => acc + (it.sets?.length ?? it.set_count ?? 0), 0)} sèries
                      </p>
                    </button>
                  ))
                )}
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
