import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { CalendarDays, Dumbbell, BarChart3, ClipboardList } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarView } from "@/components/gym/CalendarView";
import { Analysis } from "@/components/gym/Analysis";
import { ExerciseManager } from "@/components/gym/ExerciseManager";
import { WorkoutBuilder } from "@/components/gym/WorkoutBuilder";
import { UserNameBadge } from "@/components/gym/UserNameBadge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/app-client";
import { fetchExercises, fetchSets, fetchDayExerciseOrders } from "@/lib/gym";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Gym Hub - Registre d'exercicis personalitzat" },
      {
        name: "description",
        content:
          "Registra els teus entrenaments de gimnàs, controla sèries, reps, pesos i volum, i visualitza la teva evolució amb gràfics clars.",
      },
      { property: "og:title", content: "Gym Hub - Registre d'exercicis personalitzat" },
      {
        property: "og:description",
        content:
          "Registra els teus entrenaments de gimnàs, controla sèries, reps, pesos i volum, i visualitza la teva evolució amb gràfics clars.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GymHub,
});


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
  const dayOrdersQuery = useQuery({
    queryKey: ["day-orders", user?.id],
    queryFn: () => fetchDayExerciseOrders(user?.id ?? ""),
    enabled: !!user,
  });

  const exercises = exercisesQuery.data ?? [];
  const sets = useMemo(() => setsQuery.data ?? [], [setsQuery.data]);
  const dayOrders = useMemo(() => dayOrdersQuery.data ?? [], [dayOrdersQuery.data]);



  const loading = exercisesQuery.isLoading || setsQuery.isLoading;

  if (authLoading) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <Skeleton className="h-40 w-full rounded-xl" />
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }


  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <UserNameBadge user={user} />
          <h1 className="mt-2 text-5xl leading-none sm:text-6xl">Gym Hub</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:inline">{user.email}</span>
          <Button variant="outline" onClick={() => supabase.auth.signOut()}>
            Tancar sessió
          </Button>
        </div>
      </header>

      <Tabs defaultValue="calendari" className="space-y-6">

        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="calendari">
            <CalendarDays className="mr-2 h-4 w-4" />
            Calendari
          </TabsTrigger>
          <TabsTrigger value="exercicis">
            <Dumbbell className="mr-2 h-4 w-4" />
            Exercicis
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
              <CalendarView sets={sets} exercises={exercises} dayOrders={dayOrders} />
            </TabsContent>


            <TabsContent value="analisi">
              <Analysis sets={sets} exercises={exercises} />
            </TabsContent>

            <TabsContent value="exercicis">
              <Tabs defaultValue="llista" className="space-y-4">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="llista">
                    <Dumbbell className="mr-2 h-4 w-4" />
                    Llista d'exercicis
                  </TabsTrigger>
                  <TabsTrigger value="workouts">
                    <ClipboardList className="mr-2 h-4 w-4" />
                    Workouts
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="llista">
                  <ExerciseManager exercises={exercises} />
                </TabsContent>
                <TabsContent value="workouts">
                  <WorkoutBuilder exercises={exercises} />
                </TabsContent>
              </Tabs>
            </TabsContent>
          </>
        )}
      </Tabs>
    </main>
  );
}
