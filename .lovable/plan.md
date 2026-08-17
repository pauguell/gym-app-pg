# Afegir sèries ràpid per exercici

Dins la targeta del dia del calendari, cada exercici ja registrat tindrà els seus propis botons per afegir una sèrie més, copiant l'última sèrie d'aquell exercici en aquell mateix dia.

## Com quedarà

A la capçalera de cada exercici del dia, al costat de la categoria:

- **Botó "Repetir"** (icona de còpia): amb un sol clic afegeix una sèrie nova amb el mateix pes / reps / durada que l'última sèrie d'aquell exercici del dia. El número de sèrie s'assigna automàticament (l'últim + 1). Mostra un toast de confirmació.
- **Botó "+ Sèrie"**: obre un mini-formulari just sota l'exercici amb pes, reps i durada ja precarregats amb els valors de l'última sèrie del dia, editables abans de guardar. Botons Guardar / Cancel·lar.

Si l'exercici encara no té cap sèrie aquell dia (cas que no es pot donar a la llista), els camps surten buits.

El botó general **"Registrar exercici / sèries"** del final es manté igual, per registrar exercicis nous del dia.

Format, colors i tipografia sense canvis.

## Detalls tècnics

- `src/lib/gym.ts`: nova funció `addSet(exerciseId, performedOn, setNumber, values)` (o reutilitzar `addSets` amb un `startNumber` opcional) perquè la sèrie afegida continuï la numeració existent en lloc de reiniciar a 1.
- `src/components/gym/CalendarView.tsx`: nou subcomponent `DayExerciseCard` amb estat local del mini-formulari i una mutació `useMutation` que crida la nova funció i fa `invalidateQueries`.
- Cap canvi a la base de dades ni a les regles d'accés.
