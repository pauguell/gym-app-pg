import { useMemo, useState } from "react";
import {
  Line,
  LineChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Trophy, TrendingUp } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  describeSet,
  estimate1RM,
  formatDate,
  setVolume,
  type Exercise,
  type SetWithExercise,
} from "@/lib/gym";

export function Analysis({
  sets,
  exercises,
}: {
  sets: SetWithExercise[];
  exercises: Exercise[];
}) {
  const categories = useMemo(
    () => [...new Set(exercises.map((e) => e.category))].sort(),
    [exercises],
  );
  const [category, setCategory] = useState("all");
  const [exerciseId, setExerciseId] = useState("all");

  const visibleExercises = useMemo(
    () => exercises.filter((e) => category === "all" || e.category === category),
    [exercises, category],
  );

  const filtered = useMemo(
    () =>
      sets.filter(
        (s) =>
          (category === "all" || s.exercise?.category === category) &&
          (exerciseId === "all" || s.exercise_id === exerciseId),
      ),
    [sets, category, exerciseId],
  );

  const records = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        category: string;
        best: SetWithExercise | null;
        best1rm: number | null;
        last: SetWithExercise | null;
        totalSets: number;
      }
    >();
    for (const s of filtered) {
      const key = s.exercise_id;
      const entry = map.get(key) ?? {
        name: s.exercise?.name ?? "—",
        category: s.exercise?.category ?? "—",
        best: null,
        best1rm: null,
        last: null,
        totalSets: 0,
      };
      entry.totalSets += 1;
      const rm = estimate1RM(s.weight_kg, s.reps);
      if (rm != null && (entry.best1rm == null || rm > entry.best1rm)) {
        entry.best1rm = rm;
        entry.best = s;
      }
      if (!entry.last || s.performed_on > entry.last.performed_on) entry.last = s;
      map.set(key, entry);
    }
    return [...map.values()].sort((a, b) => (b.best1rm ?? 0) - (a.best1rm ?? 0));
  }, [filtered]);

  const evolution = useMemo(() => {
    const map = new Map<string, { date: string; rm: number; volum: number; series: number }>();
    for (const s of filtered) {
      const entry = map.get(s.performed_on) ?? {
        date: s.performed_on,
        rm: 0,
        volum: 0,
        series: 0,
      };
      entry.rm = Math.max(entry.rm, estimate1RM(s.weight_kg, s.reps) ?? 0);
      entry.volum += setVolume(s);
      entry.series += 1;
      map.set(s.performed_on, entry);
    }
    return [...map.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({ ...d, label: formatDate(d.date).slice(0, 5) }));
  }, [filtered]);

  const lastByExercise = useMemo(() => {
    const map = new Map<string, SetWithExercise[]>();
    for (const s of filtered) {
      const list = map.get(s.exercise_id) ?? [];
      list.push(s);
      map.set(s.exercise_id, list);
    }
    return [...map.values()]
      .map((list) => {
        const lastDate = list.reduce((a, s) => (s.performed_on > a ? s.performed_on : a), "");
        return {
          date: lastDate,
          name: list[0]?.exercise?.name ?? "—",
          category: list[0]?.exercise?.category ?? "—",
          sets: list
            .filter((s) => s.performed_on === lastDate)
            .sort((a, b) => a.set_number - b.set_number),
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <Card className="panel">
        <CardHeader>
          <CardTitle className="text-2xl">Filtres</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Categoria</Label>
            <Select
              value={category}
              onValueChange={(v) => {
                setCategory(v);
                setExerciseId("all");
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Totes les categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Exercici</Label>
            <Select value={exerciseId} onValueChange={setExerciseId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tots els exercicis</SelectItem>
                {visibleExercises.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="records">
        <TabsList className="w-full">
          <TabsTrigger value="records" className="flex-1">
            <Trophy className="mr-2 h-4 w-4" /> Rècords
          </TabsTrigger>
          <TabsTrigger value="evolucio" className="flex-1">
            <TrendingUp className="mr-2 h-4 w-4" /> Evolució
          </TabsTrigger>
          <TabsTrigger value="ultims" className="flex-1">
            Últims entrenaments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="records" className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {records.map((r) => (
              <Card key={r.name} className="panel">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-xl leading-tight">{r.name}</CardTitle>
                    <Badge variant="outline">{r.category}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-lg bg-primary/10 p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      1RM estimat (Epley)
                    </p>
                    <p className="font-display text-3xl text-primary">
                      {r.best1rm != null ? `${r.best1rm} kg` : "—"}
                    </p>
                    {r.best && (
                      <p className="text-xs text-muted-foreground">
                        Millor sèrie: {describeSet(r.best)} · {formatDate(r.best.performed_on)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>Últim: {r.last ? formatDate(r.last.performed_on) : "—"}</span>
                    <span>{r.totalSets} sèries</span>
                  </div>
                </CardContent>
              </Card>
            ))}
            {records.length === 0 && (
              <p className="text-sm text-muted-foreground">Cap dada amb aquests filtres.</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="evolucio" className="mt-4 space-y-6">
          <Card className="panel">
            <CardHeader>
              <CardTitle className="text-2xl">1RM estimat per dia</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evolution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} unit=" kg" />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: "0.75rem",
                      color: "var(--popover-foreground)",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rm"
                    name="1RM"
                    stroke="var(--chart-1)"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "var(--chart-1)" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="panel">
            <CardHeader>
              <CardTitle className="text-2xl">Volum total per dia (kg)</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={evolution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip
                    cursor={{ fill: "var(--secondary)" }}
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: "0.75rem",
                      color: "var(--popover-foreground)",
                    }}
                  />
                  <Bar dataKey="volum" name="Volum" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ultims" className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {lastByExercise.map((item) => (
              <Card key={item.name} className="panel">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-xl leading-tight">{item.name}</CardTitle>
                    <Badge variant="outline">{item.category}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{formatDate(item.date)}</p>
                </CardHeader>
                <CardContent className="space-y-2">
                  {item.sets.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-lg bg-secondary/60 px-3 py-2 text-sm"
                    >
                      <span className="text-muted-foreground">Sèrie {s.set_number}</span>
                      <span className="font-medium">{describeSet(s)}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
            {lastByExercise.length === 0 && (
              <p className="text-sm text-muted-foreground">Cap dada amb aquests filtres.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
