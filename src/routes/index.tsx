import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Activity, CalendarDays, Dumbbell, Flame, Timer, BarChart3, PlusCircle } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LogForm } from "@/components/gym/LogForm";
import { DeleteList } from "@/components/gym/DeleteList";
import { CalendarView } from "@/components/gym/CalendarView";
import { Analysis } from "@/components/gym/Analysis";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { fetchExercises, fetchSets, setVolume } from "@/lib/gym";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Gym Hub — Registre de força, 1RM i volum" },
      {
        name: "description",
        content:
          "Registra sèries, controla el volum d'entrenament, estima el teu 1RM i visualitza l'evolució amb gràfics clars.",
      },
      { property: "og:title", content: "Gym Hub — Registre de força, 1RM i volum" },
      {
        property: "og:description",
        content:
          "Registra sèries, controla el volum d'entrenament, estima el teu 1RM i visualitza l'evolució amb gràfics clars.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GymHub,
});

function StatCard({
  icon: Icon,
  label,
  value,
  suffix,
}: {
  icon: typeof Flame;
  label: string;
  value: string | number;
  suffix?: string;
}) {
  return (
    <Card className="panel">
      <CardContent className="flex items-center gap-4 p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="font-display text-2xl leading-tight">
            {value}
            {suffix ? <span className="ml-1 text-base text-muted-foreground">{suffix}</span> : null}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function GymHub() {
  const { user, loading: authLoading } = useAuth();
  const exercisesQuery = useQuery({
    queryKey: ["exercises"],
    queryFn: fetchExercises,
    enabled: !!user,
  });
  const setsQuery = useQuery({
    queryKey: ["sets", user?.id],
    queryFn: fetchSets,
    enabled: !!user,
  });

  const exercises = exercisesQuery.data ?? [];
  const sets = useMemo(() => setsQuery.data ?? [], [setsQuery.data]);

  const stats = useMemo(() => {
    const days = new Set(sets.map((s) => s.performed_on));
    const volume = sets.reduce((acc, s) => acc + setVolume(s), 0);
    const minutes = sets.reduce((acc, s) => acc + (s.duration_min ?? 0), 0);
    return {
      series: sets.length,
      days: days.size,
      volume: Math.round(volume),
      minutes: Math.round(minutes),
      exercises: exercises.length,
    };
  }, [sets, exercises]);

  const loading = exercisesQuery.isLoading || setsQuery.isLoading;

  if (authLoading) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Skeleton className="h-40 w-full rounded-xl" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex min-h-[80vh] w-full max-w-2xl flex-col justify-center px-4 py-12">
        <p className="flex items-center gap-2 text-sm uppercase tracking-[0.25em] text-primary">
          <Dumbbell className="h-4 w-4" /> Gym Hub
        </p>
        <h1 className="mt-2 text-5xl leading-none sm:text-6xl">Entra al teu entrenament</h1>
        <p className="mt-4 text-muted-foreground">
          Inicia sessió per desbloquejar el calendari, el registre de sèries i l'anàlisi d'1RM i
          volum. Només veuràs els teus propis registres.
        </p>
        <Button asChild className="mt-8 w-fit" size="lg">
          <Link to="/auth">Iniciar sessió</Link>
        </Button>
      </main>
    );
  }


  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
        <p className="flex items-center gap-2 text-sm uppercase tracking-[0.25em] text-primary">
          <Dumbbell className="h-4 w-4" /> Pau Güell
        </p>
        <h1 className="mt-2 text-5xl leading-none sm:text-6xl">Gym Hub</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Control de volum de sèries, estimació d'1RM, durada i històric de rècords — tot en una
          sola pantalla, clar i visual.
        </p>
        </div>
        {user ? (
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">{user.email}</span>
            <Button variant="outline" onClick={() => supabase.auth.signOut()}>
              Tancar sessió
            </Button>
          </div>
        ) : (
          <Button asChild>
            <Link to="/auth">Iniciar sessió</Link>
          </Button>
        )}
      </header>

      <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)
        ) : (
          <>
            <StatCard icon={Activity} label="Sèries totals" value={stats.series} />
            <StatCard icon={Flame} label="Volum acumulat" value={stats.volume} suffix="kg" />
            <StatCard icon={CalendarDays} label="Dies entrenats" value={stats.days} />
            <StatCard icon={Timer} label="Temps registrat" value={stats.minutes} suffix="min" />
          </>
        )}
      </section>

      <Tabs defaultValue="calendari" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="calendari">
            <CalendarDays className="mr-2 h-4 w-4" />
            Calendari
          </TabsTrigger>
          <TabsTrigger value="registrar">
            <PlusCircle className="mr-2 h-4 w-4" />
            Registrar
          </TabsTrigger>
          <TabsTrigger value="analisi">
            <BarChart3 className="mr-2 h-4 w-4" />
            Anàlisi
          </TabsTrigger>
        </TabsList>

        {loading ? (
          <Skeleton className="h-96 w-full rounded-xl" />
        ) : (
          <>
            <TabsContent value="calendari">
              <CalendarView sets={sets} />
            </TabsContent>
            <TabsContent value="registrar">
              {user ? (
                <div className="grid gap-6 lg:grid-cols-2">
                  <LogForm exercises={exercises} sets={sets} />
                  <DeleteList sets={sets} />
                </div>
              ) : (
                <Card className="panel">
                  <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
                    <p className="text-lg">Inicia sessió per registrar i gestionar entrenaments</p>
                    <p className="max-w-md text-sm text-muted-foreground">
                      Les dades que veus ara són d'exemple. Amb el teu compte, els teus registres
                      seran privats i només tu els podràs editar o esborrar.
                    </p>
                    <Button asChild>
                      <Link to="/auth">Iniciar sessió</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
            <TabsContent value="analisi">
              <Analysis sets={sets} exercises={exercises} />
            </TabsContent>
          </>
        )}
      </Tabs>
    </main>
  );
}
