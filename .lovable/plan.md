# Nova pestanya "Exercicis"

Gestió del catàleg d'exercicis de l'usuari des d'una tercera pestanya, al costat de Calendari i Anàlisi.

## Com funcionarà

1. **Selecció de grup muscular** — a dalt, una fila de botons/chips amb els grups (Pit, Esquena, Cames, Espatlles, Braços, Core, Cardio, Altres). Es mostra el nombre d'exercicis de cada grup.
2. **Llista d'exercicis del grup seleccionat** — cada fila mostra el nom i, a la dreta, dos botons:
   - **Moure** → obre un diàleg per triar el nou grup muscular i confirmar.
   - **Eliminar** → obre un diàleg de confirmació que avisa quantes sèries registrades s'esborraran juntament amb l'exercici.
3. **Afegir exercici** — botó al final de la llista que obre un diàleg amb un camp de nom; es crea dins del grup seleccionat. Es bloqueja si ja existeix un exercici amb el mateix nom.

Tots els canvis refresquen automàticament el calendari i l'anàlisi.

## Detalls tècnics

- `src/lib/gym.ts`: afegir `updateExerciseCategory(id, category)`, `deleteExercise(id)` (esborra primer `workout_sets` de l'exercici i després l'exercici) i `countSetsForExercise(id)`; totes passen per `requireUserId()` i filtren per `user_id`.
- Nou `src/components/gym/ExerciseManager.tsx` amb la selecció de grup, la llista i els diàlegs (`alert-dialog` per confirmar moure/eliminar, `dialog` + `select` per triar grup i per afegir nom).
- `src/routes/index.tsx`: `TabsList` passa a 3 columnes amb la nova pestanya "Exercicis" i el seu `TabsContent`.
- Mutacions amb `useMutation` + `invalidateQueries(["exercises"])` i `["sets"]`, i `toast` de confirmació/error.
- Es reutilitza l'estil actual (panells glass, tipografia i accents per categoria existents).
