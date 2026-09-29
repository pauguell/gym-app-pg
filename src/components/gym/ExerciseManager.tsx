import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dumbbell, MoveRight, Trash2, Plus, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EXERCISE_TYPES,
  createExercise,
  countSetsForExercise,
  deleteExercise,
  renameExercise,
  updateExerciseCategory,
  updateExerciseType,
  type Exercise,
  type ExerciseType,
} from "@/lib/gym";
import { CATEGORY_ICONS } from "@/components/gym/category-icons";
import { useCategories } from "@/hooks/useCategories";
import { CategoryManager } from "@/components/gym/CategoryManager";

const TYPE_LABELS: Record<ExerciseType, string> = {
  strength: "Força",
  cardio: "Cardio",
  isometric: "Isomètric",
};

type Props = { exercises: Exercise[] };

export function ExerciseManager({ exercises }: Props) {
  const qc = useQueryClient();
  const { names: CATEGORIES } = useCategories();
  const [categoryState, setCategory] = useState<string>("");
  const category = CATEGORIES.includes(categoryState) ? categoryState : (CATEGORIES[0] ?? "");

  const [moveTarget, setMoveTarget] = useState<Exercise | null>(null);
  const [moveCategory, setMoveCategory] = useState<string>("");
  const [deleteTarget, setDeleteTarget] = useState<Exercise | null>(null);
  const [deleteCount, setDeleteCount] = useState<number | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<ExerciseType>("strength");
  const [renameTarget, setRenameTarget] = useState<Exercise | null>(null);
  const [renameName, setRenameName] = useState("");
  const [renameType, setRenameType] = useState<ExerciseType>("strength");

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of exercises) map.set(e.category, (map.get(e.category) ?? 0) + 1);
    return map;
  }, [exercises]);

  const list = useMemo(
    () =>
      exercises
        .filter((e) => e.category === category)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [exercises, category],
  );

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["exercises"] });
    qc.invalidateQueries({ queryKey: ["sets"] });
  };

  const moveMutation = useMutation({
    mutationFn: (vars: { id: string; category: string }) =>
      updateExerciseCategory(vars.id, vars.category),
    onSuccess: () => {
      toast.success("Exercici mogut");
      setMoveTarget(null);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteExercise(id),
    onSuccess: () => {
      toast.success("Exercici eliminat");
      setDeleteTarget(null);
      setDeleteCount(null);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addMutation = useMutation({
    mutationFn: (vars: { name: string; category: string; exerciseType: ExerciseType }) =>
      createExercise(vars.name, vars.category, vars.exerciseType),
    onSuccess: () => {
      toast.success("Exercici afegit");
      setAddOpen(false);
      setNewName("");
      setNewType("strength");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const renameMutation = useMutation({
    mutationFn: async (vars: {
      id: string;
      name: string;
      exerciseType: ExerciseType;
    }) => {
      await renameExercise(vars.id, vars.name);
      await updateExerciseType(vars.id, vars.exerciseType);
    },
    onSuccess: () => {
      toast.success("Exercici actualitzat");
      setRenameTarget(null);
      setRenameName("");
      setRenameType("strength");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function openDelete(ex: Exercise) {
    setDeleteTarget(ex);
    setDeleteCount(null);
    try {
      setDeleteCount(await countSetsForExercise(ex.id));
    } catch {
      setDeleteCount(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Dumbbell className="h-5 w-5 text-primary" /> Exercicis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c] ?? Dumbbell;
            const active = c === category;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                aria-pressed={active}
                className={`relative mx-auto flex aspect-square w-full max-w-[110px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center transition-colors ${
                  active
                    ? "border-primary bg-primary/15 text-foreground"
                    : "border-border/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                <Icon className={`h-6 w-6 ${active ? "text-primary" : ""}`} />
                <span className="text-[11px] leading-tight">{c}</span>
                <Badge
                  variant="secondary"
                  className="absolute right-1 top-1 h-5 min-w-5 justify-center px-1 text-[10px]"
                >
                  {counts.get(c) ?? 0}
                </Badge>
              </button>
            );
          })}
        </div>
        <CategoryManager exercises={exercises} />

        <div className="space-y-2">
          {list.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Encara no hi ha exercicis en aquest grup muscular.
            </p>
          ) : (
            list.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
              >
                <span className="truncate">{ex.name}</span>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Editar exercici"
                    onClick={() => {
                      setRenameTarget(ex);
                      setRenameName(ex.name);
                      setRenameType(ex.exercise_type ?? "strength");
                    }}
                  >
                    <Pencil className="h-4 w-4 sm:mr-1" />
                    <span className="hidden sm:inline">Editar</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setMoveTarget(ex);
                      setMoveCategory(ex.category);
                    }}
                  >
                    <MoveRight className="h-4 w-4 sm:mr-1" />
                    <span className="hidden sm:inline">Moure</span>
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => openDelete(ex)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}

          <Button className="w-full" variant="secondary" onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Afegir exercici nou
          </Button>
        </div>
      </CardContent>

      {/* Moure */}
      <Dialog open={!!moveTarget} onOpenChange={(o) => !o && setMoveTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Moure exercici</DialogTitle>
            <DialogDescription>
              Tria el nou grup muscular per «{moveTarget?.name}».
            </DialogDescription>
          </DialogHeader>
          <Select value={moveCategory} onValueChange={setMoveCategory}>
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveTarget(null)}>
              Cancel·lar
            </Button>
            <Button
              disabled={moveMutation.isPending || moveCategory === moveTarget?.category}
              onClick={() =>
                moveTarget &&
                moveMutation.mutate({ id: moveTarget.id, category: moveCategory })
              }
            >
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Eliminar */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(o) => {
          if (!o) {
            setDeleteTarget(null);
            setDeleteCount(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar exercici</DialogTitle>
            <DialogDescription>
              Segur que vols eliminar «{deleteTarget?.name}»?
              {deleteCount != null && deleteCount > 0
                ? ` També s'esborraran ${deleteCount} sèries registrades.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel·lar
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Editar */}
      <Dialog
        open={!!renameTarget}
        onOpenChange={(o) => {
          if (!o) setRenameTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar exercici</DialogTitle>
            <DialogDescription>
              Els registres de sèries es conserven; només canvia el nom o el tipus.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rename-exercise">Nom de l'exercici</Label>
              <Input
                id="rename-exercise"
                value={renameName}
                onChange={(e) => setRenameName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rename-type">Tipus d'exercici</Label>
              <Select value={renameType} onValueChange={(v) => setRenameType(v as ExerciseType)}>
                <SelectTrigger id="rename-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXERCISE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>
              Cancel·lar
            </Button>
            <Button
              disabled={
                renameMutation.isPending ||
                !renameName.trim() ||
                (renameName.trim() === renameTarget?.name &&
                  renameType === renameTarget?.exercise_type)
              }
              onClick={() =>
                renameTarget &&
                renameMutation.mutate({
                  id: renameTarget.id,
                  name: renameName,
                  exerciseType: renameType,
                })
              }
            >
              Desar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Afegir */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Afegir exercici</DialogTitle>
            <DialogDescription>Es crearà dins del grup «{category}».</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-exercise">Nom de l'exercici</Label>
              <Input
                id="new-exercise"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Press banca inclinat"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-type">Tipus d'exercici</Label>
              <Select value={newType} onValueChange={(v) => setNewType(v as ExerciseType)}>
                <SelectTrigger id="new-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXERCISE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel·lar
            </Button>
            <Button
              disabled={addMutation.isPending || !newName.trim()}
              onClick={() => addMutation.mutate({ name: newName, category, exerciseType: newType })}
            >
              Afegir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
