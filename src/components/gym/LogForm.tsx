import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  addSets,
  ensureExercise,
  toISODate,
  CATEGORIES,
  type Exercise,
  type SetWithExercise,
  formatDate,
  describeSet,
} from "@/lib/gym";

type Row = { weight: string; reps: string; duration: string };

const emptyRow: Row = { weight: "", reps: "", duration: "" };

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
  const [exerciseId, setExerciseId] = useState<string>("");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<string>("Pit");
  const [ownDate, setOwnDate] = useState(toISODate(new Date()));
  const date = fixedDate ?? ownDate;
  const setDate = setOwnDate;
  const [rows, setRows] = useState<Row[]>([{ ...emptyRow }, { ...emptyRow }, { ...emptyRow }]);

  const isNew = exerciseId === "__new__";

  const lastForExercise = useMemo(() => {
    if (!exerciseId || isNew) return null;
    const filtered = sets.filter((s) => s.exercise_id === exerciseId);
    return filtered[0] ?? null;
  }, [sets, exerciseId, isNew]);

  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = rows
        .map((r) => ({
          weight_kg: r.weight === "" ? null : Number(r.weight),
          reps: r.reps === "" ? null : Number(r.reps),
          duration_min: r.duration === "" ? null : Number(r.duration),
        }))
        .filter((r) => r.weight_kg !== null || r.reps !== null || r.duration_min !== null);

      if (parsed.length === 0) throw new Error("Afegeix com a mínim una sèrie amb dades.");

      let id = exerciseId;
      if (isNew) {
        if (!newName.trim()) throw new Error("Escriu el nom del nou exercici.");
        id = await ensureExercise(newName, newCategory);
      }
      if (!id) throw new Error("Selecciona un exercici.");

      await addSets({ exerciseId: id, performedOn: date, sets: parsed });
    },
    onSuccess: () => {
      toast.success("Sèries registrades!");
      setRows([{ ...emptyRow }, { ...emptyRow }, { ...emptyRow }]);
      setNewName("");
      queryClient.invalidateQueries();
      onDone?.();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateRow = (i: number, key: keyof Row, value: string) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));

  return (
    <Card className="panel">
      <CardHeader>
        <CardTitle className="text-2xl">
          Registrar sèries{fixedDate ? ` · ${formatDate(fixedDate)}` : ""}
        </CardTitle>
        {lastForExercise ? (
          <p className="text-sm text-muted-foreground">
            Últim registre: {formatDate(lastForExercise.performed_on)} →{" "}
            {describeSet(lastForExercise)}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {fixedDate
              ? "Tria un exercici i omple les sèries d'aquest dia."
              : "Tria un exercici, la data i omple les sèries."}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Exercici</Label>
            <Select value={exerciseId} onValueChange={setExerciseId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona un exercici" />
              </SelectTrigger>
              <SelectContent>
                {exercises.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name} · {e.category}
                  </SelectItem>
                ))}
                <SelectItem value="__new__">+ Nou exercici…</SelectItem>
              </SelectContent>
            </Select>
          </div>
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
        </div>

        {isNew && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="newName">Nom del nou exercici</Label>
              <Input
                id="newName"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex: Press Inclinat"
              />
            </div>
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select value={newCategory} onValueChange={setNewCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="hidden grid-cols-[2.5rem_1fr_1fr_1fr_2.5rem] gap-3 text-xs uppercase tracking-wide text-muted-foreground sm:grid">
            <span>#</span>
            <span>Pes (kg)</span>
            <span>Reps</span>
            <span>Durada (min)</span>
            <span />
          </div>
          {rows.map((row, i) => (
            <div
              key={i}
              className="grid grid-cols-2 items-center gap-3 sm:grid-cols-[2.5rem_1fr_1fr_1fr_2.5rem]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                {i + 1}
              </span>
              <Input
                inputMode="decimal"
                placeholder="kg"
                value={row.weight}
                onChange={(e) => updateRow(i, "weight", e.target.value)}
              />
              <Input
                inputMode="numeric"
                placeholder="reps"
                value={row.reps}
                onChange={(e) => updateRow(i, "reps", e.target.value)}
              />
              <Input
                inputMode="decimal"
                placeholder="min"
                value={row.duration}
                onChange={(e) => updateRow(i, "duration", e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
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
      </CardContent>
    </Card>
  );
}
