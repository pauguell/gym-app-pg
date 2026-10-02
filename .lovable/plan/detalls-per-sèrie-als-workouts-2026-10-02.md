# Detalls per sèrie als workouts

## Què canvia per a tu
- Al crear o editar un workout, cada exercici mostra una fila per sèrie amb els camps que té activats (Pes, Reps, Temps), igual que al Calendari.
- Botons "+ Sèrie" (copia l'última sèrie) i eliminar sèrie, en lloc del comptador de número de sèries.
- Els camps són opcionals: si els deixes buits, la sèrie s'importa buida com fins ara.
- A la llista de workouts, cada exercici mostra el resum de sèries (p. ex. "3 × 60 kg x 10 reps").
- En **Importar workout** al Calendari, les sèries es creen ja amb aquests valors (els pots editar després).
- Els workouts existents es mantenen: les seves sèries apareixen buides fins que les emplenis.

## Base de dades (cal executar-ho tu)
Com que les dades són al teu Supabase propi, et donaré un script SQL per al SQL Editor: afegeix a `workout_plan_items` una columna `sets` (llista JSON de sèries amb pes/reps/temps). La columna `set_count` es manté i s'actualitza automàticament per compatibilitat.

## Detalls tècnics
- `workout_plan_items.sets jsonb not null default '[]'` (array de `{weight_kg, reps, duration_min}`).
- `src/lib/workouts.ts`: `PlanItemInput` amb `sets[]`; `replaceItems` guarda `sets` i `set_count = sets.length`; `fetchWorkoutPlans` llegeix `sets` (si buit, genera `set_count` sèries buides); `applyWorkoutPlan` insereix els valors de cada sèrie.
- `WorkoutBuilder.tsx`: `DraftItem.sets`, editor de files per sèrie usant `fieldsForExercise`, resum amb `describeSet` a les targetes.
- Fallback: si la columna encara no existeix, l'app avisa amb un error clar en guardar.
