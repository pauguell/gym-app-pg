# Correccions al creador de Workouts

## 1. Causa de l'error en guardar (punt 3)

L'app llegeix i escriu al **teu propi Supabase** (`app-client.ts` → `VITE_APP_SUPABASE_URL`), però la migració que va crear `workout_plans` i `workout_plan_items` es va aplicar al backend de Lovable, no al teu projecte. Per això surt "Could not find the table public.workout_plans".

Com que el teu projecte no és gestionable des d'aquí (no hi ha cadena de connexió ni SQL editor accessible), caldrà que executis tu aquest SQL al SQL Editor del teu Supabase. Un cop fet, l'app funcionarà sense cap més canvi de connexió.

```sql
create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workout_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.workout_plans(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  position integer not null default 0,
  set_count integer not null default 3,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.workout_plans to authenticated;
grant all on public.workout_plans to service_role;
grant select, insert, update, delete on public.workout_plan_items to authenticated;
grant all on public.workout_plan_items to service_role;

alter table public.workout_plans enable row level security;
alter table public.workout_plan_items enable row level security;

create policy workout_plans_manage_own on public.workout_plans
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy workout_plan_items_manage_own on public.workout_plan_items
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create index if not exists workout_plan_items_plan_idx on public.workout_plan_items(plan_id);
```

## 2. Dades per usuari (punt 4)

Les polítiques de dalt ja garanteixen que cada usuari només veu i modifica els seus workouts. A més, el codi ja filtra per `user_id` i escriu `user_id` de l'usuari autenticat en crear plans i ítems. No cal cap canvi de codi addicional.

## 3. Selecció d'un sol exercici a la vegada (punt 1)

Al creador de workouts, el filtre passarà a mode "selecció única": en clicar un exercici, aquest queda com a exercici en curs (i substitueix l'anterior si encara no s'ha afegit). Els exercicis ja afegits a la llista del workout no es toquen.

## 4. Botons segons l'estat (punt 2)

- Exercici acabat de seleccionar i encara no desat a la llista: només es mostra el control de nombre de sèries i el botó **Afegir al workout** (guardar).
- Un cop afegit, la fila mostra els botons **amunt**, **avall** i **eliminar**, com ara.

## 5. Importació més ràpida (punt 5)

Ara la importació fa una consulta del pla i després una crida d'inserció per cada exercici, en sèrie. Es canviarà per l'opció més ràpida però segura: **una sola lectura** dels ítems del pla (només l'ítem i el seu `exercise_id`, sense tornar a carregar tots els plans) i **una sola inserció en bloc** de totes les sèries buides, de manera que o s'insereix tot o no s'insereix res. El `set_number` de cada sèrie es calcula a partir de les sèries que ja hi ha al dia (dades que el Calendari ja té en memòria), evitant consultes extra. Els workouts es precarreguen en obrir el diàleg d'importació perquè la llista aparegui a l'instant, es bloqueja el botó mentre s'importa per evitar duplicats per doble clic, i al final es fa una única invalidació de la cache del calendari amb missatge d'error clar si alguna cosa falla.

## Detalls tècnics

- `src/components/gym/ExerciseFilter.tsx`: nova prop `mode="single" | "multi"` (per defecte multi, perquè Anàlisi no canviï).
- `src/components/gym/WorkoutBuilder.tsx`: estat `pending` (exercici seleccionat + set_count) separat d'`items`; render condicional dels botons; el filtre s'usa en mode single.
- `src/lib/workouts.ts`: `applyWorkoutPlan` construirà totes les files de `workout_sets` i les inserirà amb un únic `insert`, calculant `set_number` a partir de les sèries existents del dia; s'evita el `fetchWorkoutPlans()` complet i es consulta només el pla concret.
- Sense canvis de disseny, colors ni icones.
