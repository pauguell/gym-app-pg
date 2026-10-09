import { useMemo, useState } from "react";
import {
  Line,
  LineChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Trophy,
  TrendingUp,
  PieChart,
  Dumbbell,
  LayoutGrid,
  ChevronDown,
  ChevronUp,
  CheckSquare,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCategoryIcon } from "@/components/gym/category-icons";
import {
  describeSet,
  estimate1RM,
  formatDate,
  type Exercise,
  type SetWithExercise,
  fieldsForExercise,
} from "@/lib/gym";

/** Paleta amb 10 tons diferents derivats dels tokens de gràfic */
const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "color-mix(in oklab, var(--chart-1) 55%, var(--foreground))",
  "color-mix(in oklab, var(--chart-2) 55%, var(--background))",
  "color-mix(in oklab, var(--chart-3) 55%, var(--foreground))",
  "color-mix(in oklab, var(--chart-4) 55%, var(--background))",
  "color-mix(in oklab, var(--chart-5) 55%, var(--foreground))",
];


const MONTHS_SHORT = [
  "gen",
  "feb",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "oct",
  "nov",
  "des",
];

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** Dilluns de la setmana d'una data ISO */
function weekStart(iso: string): Date {
  const date = parseISO(iso);
  const day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  return date;
}

function weekLabel(start: Date): string {
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const sameMonth = start.getMonth() === end.getMonth();
  return sameMonth
    ? `${start.getDate()}-${end.getDate()} ${MONTHS_SHORT[end.getMonth()]}`
    : `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]}-${end.getDate()} ${
        MONTHS_SHORT[end.getMonth()]
      }`;
}

const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "0.75rem",
  color: "var(--popover-foreground)",
  fontSize: "0.8rem",
};

export function Analysis({
  sets,
  exercises,
}: {
  sets: SetWithExercise[];
  exercises: Exercise[];
}) {
  const iconFor = useCategoryIcon();
  const categories = useMemo(
    () => [...new Set(exercises.map((e) => e.category))].sort(),
    [exercises],
  );
  const [categoriesSelected, setCategoriesSelected] = useState<string[]>(["all"]);
  const [exerciseIds, setExerciseIds] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(true);

  const visibleExercises = useMemo(
    () =>
      exercises
        .filter(
          (e) =>
            categoriesSelected.includes("all") ||
            categoriesSelected.includes(e.category),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [exercises, categoriesSelected],
  );

  const toggleExercise = (id: string) =>
    setExerciseIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const filtered = useMemo(
    () =>
      sets.filter(
        (s) =>
          (categoriesSelected.includes("all") ||
            categoriesSelected.includes(s.exercise?.category ?? "")) &&
          (exerciseIds.length === 0 || exerciseIds.includes(s.exercise_id)),
      ),
    [sets, categoriesSelected, exerciseIds],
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
      if (
        !entry.last ||
        s.performed_on > entry.last.performed_on ||
        (s.performed_on === entry.last.performed_on && s.set_number >= entry.last.set_number)
      ) {
        entry.last = s;
      }
      map.set(key, entry);
    }
    return [...map.values()].sort((a, b) => (b.best1rm ?? 0) - (a.best1rm ?? 0));
  }, [filtered]);

  /** Evolució del 1RM: només exercicis de força */
  const strengthSets = useMemo(
    () => filtered.filter((s) => (() => { const f = fieldsForExercise(s.exercise); return f.weight && f.reps; })()),
    [filtered],
  );

  /** Un gràfic per exercici de força */
  const evolution = useMemo(() => {
    type Point = { date: string; rm: number; weight: number | null; reps: number | null };
    const byExercise = new Map<string, { id: string; name: string; days: Map<string, Point> }>();
    for (const s of strengthSets) {
      const rm = estimate1RM(s.weight_kg, s.reps);
      if (rm == null) continue;
      const ex = byExercise.get(s.exercise_id) ?? {
        id: s.exercise_id,
        name: s.exercise?.name ?? "—",
        days: new Map<string, Point>(),
      };
      const day = ex.days.get(s.performed_on);
      if (!day || rm > day.rm) {
        ex.days.set(s.performed_on, {
          date: s.performed_on,
          rm,
          weight: s.weight_kg,
          reps: s.reps,
        });
      }
      byExercise.set(s.exercise_id, ex);
    }
    return [...byExercise.values()]
      .map((ex) => ({
        id: ex.id,
        name: ex.name,
        points: [...ex.days.values()]
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((d) => ({ ...d, label: formatDate(d.date).slice(0, 5) })),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [strengthSets]);


  /** Distribució muscular: sèries per setmana i grup muscular */
  const distribution = useMemo(() => {
    const rows = filtered.filter(
      (s) =>
        fieldsForExercise(s.exercise).reps,
    );
    const groups = [...new Set(rows.map((s) => s.exercise?.category ?? "Altres"))].sort();
    const map = new Map<string, Record<string, number | string>>();
    for (const s of rows) {
      const start = weekStart(s.performed_on);
      const key = start.toISOString().slice(0, 10);
      const entry = map.get(key) ?? { key, label: weekLabel(start) };
      const group = s.exercise?.category ?? "Altres";
      entry[group] = ((entry[group] as number) ?? 0) + 1;
      map.set(key, entry);
    }
    const data = [...map.values()].sort((a, b) =>
      String(a["key"]).localeCompare(String(b["key"])),
    );
    return { data, groups };
  }, [filtered]);

  return (
    <div className="space-y-6">
      <Card className="panel">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="text-2xl">Filtres</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
            className="shrink-0"
          >
            {filtersOpen ? (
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
        {filtersOpen ? (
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
                    onClick={() => {
                      setCategoriesSelected((prev) => {
                        if (c === "all") return ["all"];
                        const withoutAll = prev.filter((x) => x !== "all");
                        if (withoutAll.includes(c)) {
                          const next = withoutAll.filter((x) => x !== c);
                          return next.length ? next : ["all"];
                        }
                        return [...withoutAll, c];
                      });
                    }}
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

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">Exercicis</p>
                <div className="flex items-center gap-1">
                  {visibleExercises.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setExerciseIds((prev) => {
                          const ids = visibleExercises.map((e) => e.id);
                          const allSelected = ids.every((id) => prev.includes(id));
                          if (allSelected) return prev.filter((id) => !ids.includes(id));
                          return [...new Set([...prev, ...ids])];
                        })
                      }
                      disabled={visibleExercises.length === 0}
                    >
                      <CheckSquare className="mr-1 h-4 w-4" />
                      Tots
                    </Button>
                  )}
                  {exerciseIds.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setExerciseIds([])}>
                      Netejar
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {visibleExercises.map((e) => {
                  const active = exerciseIds.includes(e.id);
                  return (
                    <button
                      key={e.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleExercise(e.id)}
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
              </div>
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
              {exerciseIds.length > 0 && ` · ${exerciseIds.length} exercici${exerciseIds.length === 1 ? "" : "s"} seleccionat${exerciseIds.length === 1 ? "" : "s"}`}
            </p>
          </CardContent>
        )}
      </Card>


      <Tabs defaultValue="records">
        <TabsList className="w-full">
          <TabsTrigger value="records" className="flex-1 px-2 text-xs sm:text-sm">
            <Trophy className="mr-1 h-4 w-4 sm:mr-2" /> Rècords
          </TabsTrigger>
          <TabsTrigger value="evolucio" className="flex-1 px-2 text-xs sm:text-sm">
            <TrendingUp className="mr-1 h-4 w-4 sm:mr-2" /> Evolució
          </TabsTrigger>
          <TabsTrigger value="distribucio" className="flex-1 px-2 text-xs sm:text-sm">
            <PieChart className="mr-1 h-4 w-4 sm:mr-2" /> Distribució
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
                  <p className="text-sm text-muted-foreground">
                    Última sèrie:{" "}
                    <span className="font-medium text-foreground">
                      {r.last ? describeSet(r.last) : "—"}
                    </span>
                    {r.last && ` · ${formatDate(r.last.performed_on)}`}
                  </p>
                </CardContent>
              </Card>
            ))}
            {records.length === 0 && (
              <p className="text-sm text-muted-foreground">Cap dada amb aquests filtres.</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="evolucio" className="mt-4 space-y-6">
          {evolution.length === 0 ? (
            <Card className="panel">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">
                  Aquest gràfic només és rellevant per a exercicis de força. Selecciona un
                  exercici de tipus Força per veure l'evolució del 1RM.
                </p>
              </CardContent>
            </Card>
          ) : (
            evolution.map((ex, idx) => {
              const color = CHART_COLORS[idx % CHART_COLORS.length] ?? "var(--chart-1)";
              return (
                <Card key={ex.id} className="panel">
                  <CardHeader>
                    <CardTitle className="text-xl sm:text-2xl">{ex.name}</CardTitle>
                    <p className="text-xs text-muted-foreground">1RM estimat per dia</p>
                  </CardHeader>
                  <CardContent className="h-64 sm:h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={ex.points}
                        margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} />
                        <YAxis
                          stroke="var(--muted-foreground)"
                          fontSize={11}
                          unit=" kg"
                          width={56}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(value: number, _name, item: any) => {
                            const p = item?.payload ?? {};
                            const detail = [
                              p.weight != null ? `${p.weight} kg` : null,
                              p.reps != null ? `${p.reps} reps` : null,
                            ]
                              .filter(Boolean)
                              .join(" x ");
                            return [`${value} kg${detail ? ` (${detail})` : ""}`, "1RM estimat"];
                          }}
                          labelFormatter={(_l, payload: any) =>
                            payload?.[0]?.payload?.date
                              ? formatDate(payload[0].payload.date)
                              : ""
                          }
                        />
                        <Line
                          type="monotone"
                          dataKey="rm"
                          name="1RM"
                          stroke={color}
                          strokeWidth={3}
                          dot={{ r: 4, fill: color }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>


        <TabsContent value="distribucio" className="mt-4">
          <Card className="panel">
            <CardHeader>
              <CardTitle className="text-xl sm:text-2xl">
                Equilibri de grups musculars
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Sèries per setmana (força i isomètrics)
              </p>
            </CardHeader>
            <CardContent className="h-72 sm:h-80">
              {distribution.data.length === 0 ? (
                <p className="text-sm text-muted-foreground">Cap dada amb aquests filtres.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={distribution.data}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis
                      dataKey="label"
                      stroke="var(--muted-foreground)"
                      fontSize={10}
                      interval="preserveStartEnd"
                    />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} allowDecimals={false} />
                    <Tooltip cursor={{ fill: "var(--secondary)" }} contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: "0.7rem" }} />
                    {distribution.groups.map((g, i) => (
                      <Bar
                        key={g}
                        dataKey={g}
                        stackId="a"
                        fill={CHART_COLORS[i % CHART_COLORS.length] ?? "var(--chart-1)"}
                        radius={i === distribution.groups.length - 1 ? [6, 6, 0, 0] : 0}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
