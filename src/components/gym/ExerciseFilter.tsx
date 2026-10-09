import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Dumbbell, LayoutGrid } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCategoryIcon } from "@/components/gym/category-icons";
import type { Exercise } from "@/lib/gym";

/**
 * Filtre de grups musculars + llista d'exercicis, amb el mateix estil que
 * els filtres de la pestanya Anàlisi. Els exercicis són "clicables": el
 * consumidor decideix què fa amb cada clic.
 */
export function ExerciseFilter({
  exercises,
  onPick,
  selectedIds = [],
  title = "Exercicis",
}: {
  exercises: Exercise[];
  onPick: (exercise: Exercise) => void;
  selectedIds?: string[];
  title?: string;
}) {
  const iconFor = useCategoryIcon();
  const categories = useMemo(
    () => [...new Set(exercises.map((e) => e.category))].sort(),
    [exercises],
  );
  const [categoriesSelected, setCategoriesSelected] = useState<string[]>(["all"]);
  const [open, setOpen] = useState(true);

  const visibleExercises = useMemo(
    () =>
      exercises
        .filter(
          (e) =>
            categoriesSelected.includes("all") || categoriesSelected.includes(e.category),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [exercises, categoriesSelected],
  );

  return (
    <Card className="panel">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-xl">{title}</CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="shrink-0"
        >
          {open ? (
            <>
              <ChevronUp className="mr-1 h-4 w-4" /> Plegar
            </>
          ) : (
            <>
              <ChevronDown className="mr-1 h-4 w-4" /> Desplegar
            </>
          )}
        </Button>
      </CardHeader>
      {open ? (
        <CardContent className="space-y-5 pt-2">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
            {["all", ...categories].map((c) => {
              const Icon = c === "all" ? LayoutGrid : iconFor(c);
              const active = categoriesSelected.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setCategoriesSelected((prev) => {
                      if (c === "all") return ["all"];
                      const withoutAll = prev.filter((x) => x !== "all");
                      if (withoutAll.includes(c)) {
                        const next = withoutAll.filter((x) => x !== c);
                        return next.length ? next : ["all"];
                      }
                      return [...withoutAll, c];
                    })
                  }
                  className={`mx-auto flex aspect-square w-full max-w-[110px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center transition-colors ${
                    active
                      ? "border-primary bg-primary/15 text-foreground"
                      : "border-border/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  <Icon className={`h-6 w-6 ${active ? "text-primary" : ""}`} />
                  <span className="text-[11px] leading-tight">{c === "all" ? "Tots" : c}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            {visibleExercises.map((e) => {
              const active = selectedIds.includes(e.id);
              return (
                <button
                  key={e.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPick(e)}
                  className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    active
                      ? "border-primary bg-primary/15 text-foreground"
                      : "border-border/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  {e.name}
                </button>
              );
            })}
            {visibleExercises.length === 0 && (
              <p className="text-sm text-muted-foreground">Cap exercici en aquest grup.</p>
            )}
          </div>
        </CardContent>
      ) : (
        <CardContent className="pb-4 pt-2">
          <p className="text-sm text-muted-foreground">
            {categoriesSelected.includes("all")
              ? "Tots els grups musculars"
              : categoriesSelected.length === 1
                ? `Grup: ${categoriesSelected[0]}`
                : `${categoriesSelected.length} grups seleccionats`}
          </p>
        </CardContent>
      )}
    </Card>
  );
}
