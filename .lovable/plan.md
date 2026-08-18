# Reanomenar exercicis a la pestanya "Exercicis"

Afegir un tercer botó a cada fila d'exercici per canviar-ne el nom, sense tocar les sèries registrades.

## Com funcionarà

1. A cada fila d'exercici apareix un botó nou **Reanomenar** (icona de llapis), al costat de "Moure" i "Eliminar".
2. En prémer-lo s'obre un diàleg amb el nom actual precarregat en un camp de text.
3. En confirmar, el nom es desa i la llista, el calendari i l'anàlisi es refresquen automàticament.
4. Es bloqueja si el nom és buit o si ja existeix un altre exercici amb el mateix nom (missatge d'error clar).
5. Com que només es canvia el nom de l'exercici (mateix identificador), totes les sèries registrades es conserven intactes i passen a mostrar el nom nou.

## Detalls tècnics

- `src/lib/gym.ts`: nova funció `renameExercise(id, name)` amb `requireUserId()`, comprovació de duplicat via `ilike` excloent el mateix `id`, i `update({ name }).eq("id", id).eq("user_id", userId)`.
- `src/components/gym/ExerciseManager.tsx`: estat `renameTarget` + `renameName`, botó amb icona `Pencil`, diàleg de reanomenar, i `useMutation` que invalida `["exercises"]` i `["sets"]` amb `toast` de confirmació/error.
- Sense canvis de base de dades ni a `workout_sets`.
