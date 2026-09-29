import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Save, ArrowLeft, Dumbbell } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  addSets,
  ensureExercise,
  toISODate,
  fieldsForType,
  missingFieldsMessage,
  type Exercise,
  type ExerciseType,
  type SetWithExercise,
  formatDate,
  describeSet,
} from "@/lib/gym";
import { CATEGORY_ICONS } from "@/components/gym/category-icons";
import { useCategories } from "@/hooks/useCategories";

type Row = { weight: string; reps: string; duration: string };

const emptyRow: Row = { weight: "", reps: "", duration: "" };

const TYPE_LABELS: Record<ExerciseType, string> = {
  strength: "Força",
  cardio: "Cardio",
  isometric: "Isomètric",
};

export function LogForm({
  exercises,
  sets,
  fixedDate,
  onDone,
}: {
  exercises: Exercise[];
  sets: SetWithExercise[];
  fixedDate?: string;
  onDone?: () => void;
}) {
  const queryClient = useQueryClient();
  const { names: CATEGORIES } = useCategories();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [category, setCategory] = useState<string | null>(null);
  const [exerciseId, setExerciseId] = useState<string>("");
  const [isNew, setIsNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<ExerciseType>("strength");
  const [ownDate, setOwnDate] = useState(toISODate(new Date()));
  const date = fixedDate ?? ownDate;
  const setDate = setOwnDate;
  const [rows, setRows] = useState<Row[]>([{ ...emptyRow }]);

  const selectedExercise = useMemo(
    () => exercises.find((e) => e.id === exerciseId) ?? null,
    [exercises, exerciseId],
  );

  const activeType: ExerciseType = isNew ? newType : (selectedExercise?.exercise_type ?? "strength");
  const fields = fieldsForType(activeType);

  const lastForExercise = useMemo(() => {
    if (!exerciseId || isNew) return null;
    const filtered = sets.filter((s) => s.exercise_id === exerciseId);
    return filtered[0] ?? null;
  }, [sets, exerciseId, isNew]);

  const exercisesByCategory = useMemo(() => {
    const map = new Map<string, Exercise[]>();
    for (const e of exercises) {
      const list = map.get(e.category) ?? [];
      list.push(e);
      map.set(e.category, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return map;
  }, [exercises]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of exercises) map.set(e.category, (map.get(e.category) ?? 0) + 1);
    return map;
  }, [exercises]);

  const resetFlow = () => {
    setStep(1);
    setCategory(null);
    setExerciseId("");
    setIsNew(false);
    setNewName("");
    setNewType("strength");
    setRows([{ ...emptyRow }]);
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = rows
        .map((r) => ({
          weight_kg: fields.weight && r.weight !== "" ? Number(r.weight) : null,
          reps: fields.reps && r.reps !== "" ? Number(r.reps) : null,
          duration_min: fields.duration && r.duration !== "" ? Number(r.duration) : null,
        }))
        .filter((r) => r.weight_kg !== null || r.reps !== null || r.duration_min !== null);

      if (parsed.length === 0) throw new Error(missingFieldsMessage(activeType));

      let id = exerciseId;
      if (isNew) {
        if (!newName.trim()) throw new Error("Escriu el nom del nou exercici.");
        id = await ensureExercise(newName, category ?? "Altres", newType);
      }
      if (!id) throw new Error("Selecciona un exercici.");


      await addSets({ exerciseId: id, performedOn: date, sets: parsed });
    },
    onSuccess: () => {
      toast.success("Sèries registrades!");
      resetFlow();
      queryClient.invalidateQueries();
      onDone?.();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateRow = (i: number, key: keyof Row, value: string) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));

  const selectCategory = (c: string) => {
    setCategory(c);
    setStep(2);
  };

  const selectExercise = (id: string) => {
    setExerciseId(id);
    setIsNew(false);
    setStep(3);
  };

  const startNewExercise = () => {
    setExerciseId("__new__");
    setIsNew(true);
    setNewName("");
    setStep(3);
  };

  const goBack = () => {
    if (step === 3) {
      setStep(2);
      setExerciseId("");
      setIsNew(false);
      setNewName("");
    } else if (step === 2) {
      setStep(1);
      setCategory(null);
    }
  };

  return (
    <Card className="panel">
      <CardHeader>
        <CardTitle className="text-2xl">
          Registrar sèries{fixedDate ? ` · ${formatDate(fixedDate)}` : ""}
        </CardTitle>
        {step === 3 && lastForExercise ? (
          <p className="text-sm text-muted-foreground">
            Últim registre: {formatDate(lastForExercise.performed_on)} →{" "}
            {describeSet(lastForExercise)}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {step === 1 && "Tria un grup muscular per començar."}
            {step === 2 && "Tria l'exercici que vols registrar."}
            {step === 3 && "Omple els detalls de les sèries."}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-5">
        {step === 1 && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
            {CATEGORIES.map((c) => {
              const Icon = CATEGORY_ICONS[c] ?? Dumbbell;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => selectCategory(c)}
                  className="relative mx-auto flex aspect-square w-full max-w-[110px] flex-col items-center justify-center gap-1.5 rounded-xl border border-border/60 p-2 text-center text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                >
                  <Icon className="h-6 w-6" />
                  <span className="text-[11px] leading-tight">{c}</span>
                  <Badge
                    variant="secondary"
                    className="absolute right-1 top-1 h-5 min-w-5 justify-center px-1 text-[10px]"
                  >
                    {categoryCounts.get(c) ?? 0}
                  </Badge>
                </button>
              );
            })}
          </div>
        )}

        {step === 2 && category && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={goBack}>
                <ArrowLeft className="mr-1 h-4 w-4" /> Enrere
              </Button>
              <span className="text-sm text-muted-foreground">{category}</span>
            </div>
            <div className="grid gap-2">
              {(exercisesByCategory.get(category) ?? []).map((ex) => (
                <Button
                  key={ex.id}
                  variant="outline"
                  className="h-auto justify-start px-4 py-3 text-left"
                  onClick={() => selectExercise(ex.id)}
                >
                  {ex.name}
                </Button>
              ))}
              <Button
                variant="secondary"
                className="h-auto justify-start px-4 py-3 text-left"
                onClick={startNewExercise}
              >
                <Plus className="mr-2 h-4 w-4" /> Nou exercici
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={goBack}>
                <ArrowLeft className="mr-1 h-4 w-4" /> Enrere
              </Button>
              <span className="text-sm font-medium">
                {isNew ? "Nou exercici" : selectedExercise?.name}
              </span>
              {!isNew && selectedExercise && (
                <Badge variant="outline" className="ml-auto">
                  {TYPE_LABELS[activeType]}
                </Badge>
              )}
            </div>

            {isNew && (
              <div className="space-y-2">
                <Label htmlFor="newName">Nom del nou exercici</Label>
                <Input
                  id="newName"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Press Inclinat"
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {(Object.keys(TYPE_LABELS) as ExerciseType[]).map((t) => (
                    <Button
                      key={t}
                      type="button"
                      size="sm"
                      variant={newType === t ? "default" : "outline"}
                      onClick={() => setNewType(t)}
                    >
                      {TYPE_LABELS[t]}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Es crearà dins del grup «{category}».
                </p>
              </div>
            )}

            {!fixedDate && (
              <div className="space-y-2">
                <Label htmlFor="date">Data</Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-3">
              {rows.map((row, i) => (
                <div
                  key={i}
                  className="relative rounded-xl border border-border/60 bg-secondary/20 p-3 sm:flex sm:items-center sm:gap-3 sm:border-0 sm:bg-transparent sm:p-0"
                >
                  {/* Mobile header: number + delete */}
                  <div className="mb-3 flex items-center justify-between sm:mb-0 sm:hidden">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                        {i + 1}
                      </span>
                      <span className="text-sm font-medium">Sèrie {i + 1}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      aria-label={`Eliminar sèrie ${i + 1}`}
                      onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Desktop number */}
                  <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary sm:flex">
                    {i + 1}
                  </span>

                  {/* Mobile fields */}
                  <div className="grid grid-cols-2 gap-3 sm:hidden">
                    {fields.weight && (
                      <div className="space-y-1">
                        <Label htmlFor={`weight-${i}`} className="text-[11px] text-muted-foreground">
                          Pes (kg)
                        </Label>
                        <Input
                          id={`weight-${i}`}
                          inputMode="decimal"
                          placeholder="0"
                          value={row.weight}
                          onChange={(e) => updateRow(i, "weight", e.target.value)}
                        />
                      </div>
                    )}
                    {fields.reps && (
                      <div className={fields.weight ? "space-y-1" : "col-span-2 space-y-1"}>
                        <Label htmlFor={`reps-${i}`} className="text-[11px] text-muted-foreground">
                          Reps
                        </Label>
                        <Input
                          id={`reps-${i}`}
                          inputMode="numeric"
                          placeholder="0"
                          value={row.reps}
                          onChange={(e) => updateRow(i, "reps", e.target.value)}
                        />
                      </div>
                    )}
                    {fields.duration && (
                      <div className="col-span-2 space-y-1">
                        <Label htmlFor={`duration-${i}`} className="text-[11px] text-muted-foreground">
                          Durada (min)
                        </Label>
                        <Input
                          id={`duration-${i}`}
                          inputMode="decimal"
                          placeholder="0"
                          value={row.duration}
                          onChange={(e) => updateRow(i, "duration", e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  {/* Desktop fields */}
                  {fields.weight && (
                    <Input
                      className="hidden flex-1 sm:block"
                      inputMode="decimal"
                      placeholder="kg"
                      value={row.weight}
                      onChange={(e) => updateRow(i, "weight", e.target.value)}
                    />
                  )}
                  {fields.reps && (
                    <Input
                      className="hidden flex-1 sm:block"
                      inputMode="numeric"
                      placeholder="reps"
                      value={row.reps}
                      onChange={(e) => updateRow(i, "reps", e.target.value)}
                    />
                  )}
                  {fields.duration && (
                    <Input
                      className="hidden flex-1 sm:block"
                      inputMode="decimal"
                      placeholder="min"
                      value={row.duration}
                      onChange={(e) => updateRow(i, "duration", e.target.value)}
                    />
                  )}

                  {/* Desktop delete */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="hidden shrink-0 sm:flex"
                    aria-label={`Eliminar sèrie ${i + 1}`}
                    onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}


              <Button
                type="button"
                variant="secondary"
                className="w-full sm:w-auto"
                onClick={() => setRows((prev) => [...prev, { ...emptyRow }])}
              >
                <Plus className="mr-2 h-4 w-4" /> Afegir sèrie
              </Button>
            </div>

            <Button
              className="w-full"
              size="lg"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              <Save className="mr-2 h-4 w-4" />
              {mutation.isPending ? "Guardant…" : "Guardar entrenament"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
