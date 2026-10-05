# Esborrar exercici sencer i dia sencer al Calendari

Afegir dos botons d'esborrat massiu a la vista del dia del Calendari, tots dos amb diàleg de confirmació (pop-up) abans d'executar-se.

## Com quedarà

1. **Esborrar un exercici sencer del dia**
   - A la capçalera de cada targeta d'exercici del dia (al costat de les fletxes d'ordre), un botó amb icona de paperera vermella.
   - En prémer-lo s'obre un diàleg de confirmació: "Eliminar «Nom exercici»? S'esborraran totes les sèries d'aquest exercici d'aquest dia. Aquesta acció no es pot desfer." amb botons "Cancel·lar" i "Eliminar" (vermell).
   - En confirmar, s'esborren totes les sèries d'aquell exercici aquell dia i la seva entrada d'ordre del dia; la vista s'actualitza i apareix un toast d'èxit.

2. **Esborrar tot el workout del dia**
   - A la targeta del dia seleccionat, a sota de la llista d'exercicis (només si el dia té sèries), un botó "Esborrar entrenament del dia" en estil destructiu.
   - Diàleg de confirmació: "Eliminar l'entrenament del dia X? S'esborraran totes les sèries de tots els exercicis d'aquest dia." amb "Cancel·lar" i "Eliminar tot".
   - En confirmar, s'esborren totes les sèries del dia i les entrades d'ordre del dia; el dia torna a mostrar "Dia de descans".

3. L'esborrat per sèrie individual es manté tal com està (sense diàleg, com ara).

## Detalls tècnics

- `src/lib/gym.ts`: dues funcions noves:
  - `deleteExerciseSetsForDay(userId, dateISO, exerciseId)` — esborra de `workout_sets` les files amb aquell `user_id`, `performed_on` i `exercise_id`, i elimina la fila corresponent de `day_exercise_orders`.
  - `deleteDaySets(userId, dateISO)` — esborra totes les files de `workout_sets` del dia i totes les files de `day_exercise_orders` del dia.
- `src/components/gym/CalendarView.tsx`:
  - `DayExerciseCard`: nova prop `onDeleteExercise`; botó paperera a la capçalera que obre un `AlertDialog` de confirmació; mutació que crida `deleteExerciseSetsForDay` i invalida `sets` i `day-orders`.
  - Vista del dia: botó "Esborrar entrenament del dia" amb el seu `AlertDialog`; mutació que crida `deleteDaySets` i invalida les consultes.
  - Es reutilitza el component `AlertDialog` de shadcn ja existent a `src/components/ui/alert-dialog.tsx` (mateix patró que la confirmació d'eliminar exercici de la pestanya Exercicis).
- Cap canvi de base de dades ni de RLS: les polítiques actuals ja permeten `DELETE` per `user_id`.

Colors, tipografia i estil actuals es mantenen.
