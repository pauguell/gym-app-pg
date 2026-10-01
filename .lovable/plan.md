# Paràmetres editables per exercici (substitueix el tipus Força/Cardio/Isomètric)

## Què canvia per a tu
- Desapareix el selector "Força / Cardio / Isomètric".
- A la pestanya **Exercicis**, cada exercici té tres interruptors: **Pes (kg)**, **Repeticions**, **Temps (min)**. Els pots activar/desactivar quan vulguis (mínim un activat).
- En crear un exercici nou (a Exercicis o des del registre del Calendari) també tries aquests paràmetres. Per defecte: Pes + Repeticions.
- El registre, l'edició de sèries, "+ Sèrie", "Repetir" i els workouts mostren només els camps activats de cada exercici.
- Els exercicis existents conserven exactament els camps que tenen ara:
  - Força → Pes + Repeticions
  - Cardio → Temps
  - Isomètric → Repeticions + Temps
- Els registres antics no es modifiquen.

## Anàlisi
- Gràfic 1RM: inclou els exercicis que tenen Pes i Repeticions activats (abans: només Força).
- Distribució muscular: inclou els exercicis amb Repeticions activades (abans: Força + Isomètric).

## Base de dades (cal executar-ho tu)
Com que les dades són al teu Supabase propi, et donaré un script SQL per enganxar al SQL Editor. Afegeix tres columnes a `exercises` (`track_weight`, `track_reps`, `track_duration`, booleans) i les omple a partir del tipus actual. La columna `exercise_type` es queda però deixa d'usar-se (marcada com a obsoleta), per seguretat.

## Detalls tècnics
- `src/lib/gym.ts`: `Exercise` passa a tenir `track_weight/track_reps/track_duration`; `fieldsForExercise(ex)` substitueix `fieldsForType`; `missingFieldsMessage(fields)` genera el missatge segons camps actius; `createExercise`/`ensureExercise` reben `SetFields`; nova `updateExerciseFields(id, fields)` (substitueix `updateExerciseType`); selects actualitzats (`fetchExercises`, `fetchSets`, `workouts.ts`).
- `ExerciseManager.tsx`: diàlegs d'afegir/editar amb 3 checkboxes en lloc del Select de tipus.
- `LogForm.tsx`, `CalendarView.tsx`, `WorkoutBuilder.tsx`: usar `fieldsForExercise`.
- `Analysis.tsx`: filtres basats en els camps.
- Fallback al codi: si les columnes noves encara són nul·les, es dedueixen de `exercise_type` perquè l'app no es trenqui abans d'executar l'script.
