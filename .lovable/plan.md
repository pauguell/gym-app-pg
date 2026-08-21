# Creador de Workouts a la pestanya "Exercicis"

La pestanya **Exercicis** passa a tenir dues sub-pestanyes:

1. **Llista d'exercicis** — exactament el que hi ha ara (grups musculars, moure, reanomenar, eliminar, afegir).
2. **Workouts** — nou creador de plans d'entrenament.

## Com funcionarà la sub-pestanya "Workouts"

- A dalt, la llista de workouts ja creats. Cada targeta mostra el nom del workout i els exercicis amb el nombre de sèries previstes (p. ex. "Press banca — 4 sèries").
- Cada workout té dos botons: **Editar** i **Eliminar** (amb confirmació).
- A sota, botó **"Nou workout"** que obre el formulari de creació.

### Formulari de creació / edició

1. Camp de **nom** del workout.
2. **Filtre d'exercicis** amb el mateix estil que la pestanya Anàlisi: botons quadrats de grups musculars (multi-selecció) + chips d'exercicis, amb "Tots" i "Netejar", i el panell plegable.
3. En clicar un exercici, s'afegeix a la llista del workout a sota, amb un control de **nombre de sèries** (botons − / + i camp numèric, per defecte 3) i un botó per treure'l.
4. Els exercicis afegits es poden reordenar amb fletxes amunt/avall.
5. Botó **"Guardar workout"** al final (i "Cancel·lar").

### Importar workout des del Calendari

- A la targeta del dia seleccionat, al costat del botó de registrar exercici, un botó nou **"Importar workout"**.
- Obre un diàleg amb la llista de workouts creats; en triar-ne un, es creen al dia seleccionat les sèries buides corresponents: per cada exercici, tantes files com sèries previstes, amb pes/reps/durada buits segons el tipus d'exercici.
- Després, es pot editar cada sèrie des del Calendari amb els botons d'edició existents.

## Detalls tècnics

### Base de dades (migració)

Dues taules noves, amb GRANTs i RLS per propietari (`user_id = auth.uid()`):

- `workout_plans`: `id`, `user_id`, `name`, `created_at`.
- `workout_plan_items`: `id`, `plan_id` (FK a `workout_plans`, on delete cascade), `exercise_id` (FK a `exercises`), `position` (int), `set_count` (int, default 3), `created_at`.

### Codi

- `src/lib/workouts.ts` (nou): `fetchWorkoutPlans()` (amb items i exercici relacionat), `createWorkoutPlan(name, items)`, `updateWorkoutPlan(id, name, items)`, `deleteWorkoutPlan(id)`, `applyWorkoutPlan(planId, dateISO)` — aquest últim reutilitza `addSets` de `src/lib/gym.ts`.
- `src/components/gym/ExerciseFilter.tsx` (nou): extreure la UI de filtre (grups + chips + "Tots"/"Netejar"/plegar) perquè Anàlisi i el creador de workouts la comparteixin, sense canviar el comportament actual d'Anàlisi.
- `src/components/gym/WorkoutBuilder.tsx` (nou): llista de workouts, formulari de creació/edició i diàlegs de confirmació.
- `src/components/gym/CalendarView.tsx`: botó "Importar workout" al dia seleccionat + diàleg de selecció, que crida `applyWorkoutPlan(planId, dia)`.
- `src/components/gym/ExerciseManager.tsx`: s'embolcalla amb `Tabs` de dues sub-pestanyes dins la pestanya Exercicis (a `ExerciseManager` o a `src/routes/index.tsx`), passant `exercises` a totes dues.
- Mutacions amb `useMutation` + `invalidateQueries(["workout-plans"])`, i també `["sets"]` en importar al calendari; `toast` de confirmació/error.
- Estil, colors i icones actuals sense canvis.
