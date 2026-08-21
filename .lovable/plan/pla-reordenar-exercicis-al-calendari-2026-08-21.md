# Pla: Reordenar exercicis al Calendari

## Objectiu
Afegir fletxes amunt/avall a la part superior dreta de cada exercici registrat en un dia del Calendari, per poder canviar l'ordre en què apareixen.

## Canvis de base de dades

Crear una nova taula `day_exercise_orders` que guardi l'ordre dels exercicis per dia i usuari:

```sql
create table public.day_exercise_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  performed_on date not null,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  position integer not null default 0,
  created_at timestamp with time zone not null default now(),
  unique (user_id, performed_on, exercise_id)
);

grant select, insert, update, delete on public.day_exercise_orders to authenticated;
grant all on public.day_exercise_orders to service_role;

alter table public.day_exercise_orders enable row level security;

create policy day_exercise_orders_manage_own on public.day_exercise_orders
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
```

## Canvis de codi

### 1. `src/lib/gym.ts`
- Afegir funcions:
  - `fetchDayExerciseOrders(userId)` → retorna llista de `{ performed_on, exercise_id, position }`.
  - `ensureDayExerciseOrder(userId, performedOn, exerciseId)` → crea un registre d'ordre al final si no existeix.
  - `updateDayExerciseOrder(userId, performedOn, exerciseOrders)` → rep un array d'`exercise_id` i reescriu les `position` per aquell dia.
- Cridar `ensureDayExerciseOrder` des de `addSet`/`addSets` per assegurar que tot exercici nou tingui una posició.
- Cridar `ensureDayExerciseOrder` des de `applyWorkoutPlan` per cada exercici importat, amb la posició del pla.

### 2. `src/routes/index.tsx`
- Carregar les ordres del dia juntament amb els sets (`fetchDayExerciseOrders`).
- Passar-les a `<CalendarView sets={sets} exercises={exercises} dayOrders={dayOrders} />`.

### 3. `src/components/gym/CalendarView.tsx`
- Rebre `dayOrders` com a prop.
- Quan es construeix `grouped` per al dia seleccionat, ordenar els grups primer per `position` de `dayOrders`, i en cas d'empat per `created_at` mínim (comportament actual).
- Al `DayExerciseCard`, afegir dos botons petits amb icones `ArrowUp` i `ArrowDown` a la cantonada superior dreta de la capçalera.
  - `ArrowUp` desactivat si és el primer exercici del dia.
  - `ArrowDown` desactivat si és l'últim exercici del dia.
- Implementar una mutació `reorderMutation` que, en fer clic a una fletxa, intercanvïi les posicions dels dos exercicis consecutius i actualitzi la base de dades amb `updateDayExerciseOrder`.
- Inicialitzar automàticament l'ordre per a exercicis antics que no tinguin registre: quan es mostra un dia, per cada exercici sense ordre, crear-ne un amb posició incremental al final.

## Resultat esperat
- A la pestanya Calendari, cada targeta d'exercici mostrarà dues petites fletxes a dalt a la dreta.
- Les fletxes permetran pujar o baixar l'exercici dins la llista del dia.
- L'ordre es mantindrà després de recarregar la pàgina.
- Els exercicis existents sense ordre definida conservaran l'ordre actual (per `created_at`) la primera vegada.
