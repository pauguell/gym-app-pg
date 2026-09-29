import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Settings2, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { createCategory, deleteCategory, type Category, type Exercise } from "@/lib/gym";
import { useCategories } from "@/hooks/useCategories";

export function CategoryManager({ exercises }: { exercises: Exercise[] }) {
  const qc = useQueryClient();
  const { categories, isError } = useCategories();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [target, setTarget] = useState<Category | null>(null);
  const [moveTo, setMoveTo] = useState("");

  const countFor = (c: string) => exercises.filter((e) => e.category === c).length;
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["exercises"] });
    qc.invalidateQueries({ queryKey: ["sets"] });
  };

  const addM = useMutation({
    mutationFn: () => createCategory(name, categories.length),
    onSuccess: () => {
      toast.success("Categoria afegida");
      setName("");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delM = useMutation({
    mutationFn: () => deleteCategory(target!, target && countFor(target.name) ? moveTo : undefined),
    onSuccess: () => {
      toast.success("Categoria eliminada");
      setTarget(null);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const targetCount = target ? countFor(target.name) : 0;
  const others = categories.filter((c) => c.id !== target?.id);

  return (
    <>
      <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>
        <Settings2 className="mr-2 h-4 w-4" /> Gestionar categories
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Categories</DialogTitle>
            <DialogDescription>Afegeix o elimina grups musculars.</DialogDescription>
          </DialogHeader>
          {isError ? (
            <p className="text-sm text-destructive">
              No s'han pogut carregar les categories. Cal executar l'script SQL a la base de dades.
            </p>
          ) : (
            <>
              <ul className="max-h-72 space-y-1 overflow-y-auto">
                {categories.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between rounded-md border border-border/60 px-3 py-1.5"
                  >
                    <span className="text-sm">
                      {c.name}{" "}
                      <span className="text-muted-foreground">({countFor(c.name)})</span>
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Eliminar ${c.name}`}
                      onClick={() => {
                        setTarget(c);
                        setMoveTo(categories.find((o) => o.id !== c.id)?.name ?? "");
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </li>
                ))}
              </ul>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addM.mutate();
                }}
              >
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nova categoria"
                />
                <Button type="submit" disabled={!name.trim() || addM.isPending}>
                  <Plus className="mr-1 h-4 w-4" /> Afegir
                </Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar «{target?.name}»?</DialogTitle>
            <DialogDescription>
              {targetCount
                ? `Té ${targetCount} exercici(s). Tria a quina categoria es mouen (les sèries es conserven).`
                : "Aquesta categoria no té exercicis."}
            </DialogDescription>
          </DialogHeader>
          {targetCount > 0 && (
            <Select value={moveTo} onValueChange={setMoveTo}>
              <SelectTrigger>
                <SelectValue placeholder="Tria categoria" />
              </SelectTrigger>
              <SelectContent>
                {others.map((c) => (
                  <SelectItem key={c.id} value={c.name}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)}>
              Cancel·lar
            </Button>
            <Button
              variant="destructive"
              disabled={delM.isPending || (targetCount > 0 && !moveTo)}
              onClick={() => delM.mutate()}
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
