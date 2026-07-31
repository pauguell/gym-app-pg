import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { deleteSet, describeSet, formatDate, type SetWithExercise } from "@/lib/gym";

export function DeleteList({ sets }: { sets: SetWithExercise[] }) {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");

  const filtered = sets
    .filter((s) =>
      `${s.exercise?.name ?? ""} ${s.exercise?.category ?? ""} ${formatDate(s.performed_on)}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .slice(0, 40);

  const mutation = useMutation({
    mutationFn: deleteSet,
    onSuccess: () => {
      toast.success("Registre eliminat");
      queryClient.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="panel">
      <CardHeader>
        <CardTitle className="text-2xl">Eliminar registres</CardTitle>
        <p className="text-sm text-muted-foreground">
          Cerca per exercici, categoria o data i esborra el que no toqui.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Cerca…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <ul className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
          {filtered.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/40 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{s.exercise?.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(s.performed_on)} · Sèrie {s.set_number} · {describeSet(s)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="hidden sm:inline-flex">
                  {s.exercise?.category}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Eliminar registre"
                  disabled={mutation.isPending}
                  onClick={() => mutation.mutate(s.id)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
          {filtered.length === 0 && (
            <li className="py-6 text-center text-sm text-muted-foreground">
              Cap registre trobat.
            </li>
          )}
        </ul>
      </CardContent>
    </Card>
  );
}
