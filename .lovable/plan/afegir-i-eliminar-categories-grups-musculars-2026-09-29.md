# Afegir i eliminar categories (grups musculars)

Ara mateix els grups musculars (Pit, Esquena, Cames, Espatlles, Braços, Core, Cardio, "Cames / Espatlles", Altres) estan fixos al codi. Passaran a ser una llista pròpia de cada usuari, editable des de la pestanya **Exercicis**.

## Com funcionarà

1. A la sub-pestanya "Llista d'exercicis", a sota dels quadres de grups musculars, apareix un botó **Gestionar categories**.
2. S'obre un diàleg amb la llista de categories:
   - **Afegir**: camp de nom + botó. No permet noms buits ni repetits.
   - **Eliminar** (icona paperera a cada fila) amb confirmació:
     - Si la categoria no té exercicis, s'elimina directament.
     - Si té exercicis, cal triar a quina altra categoria es mouen abans d'eliminar-la (les sèries registrades no es perden).
3. Els quadres de grups musculars de tota l'app (Exercicis, Registrar al Calendari, filtres d'Anàlisi i Workouts) usaran aquesta llista.
4. Les categories noves reben una icona genèrica; les existents conserven la seva icona.
5. Primera càrrega: la llista es crea automàticament amb les categories que ja uses als teus exercicis + les per defecte, així res no desapareix. Després podràs eliminar "Cames / Espatlles" (movent-ne els exercicis) i deixar-ho net.

## Pas manual necessari

Com que les dades són al teu Supabase propi, et donaré un script SQL (idempotent) per executar al SQL Editor abans de provar-ho.

## Detalls tècnics

- Nova taula `exercise_categories (id, user_id default auth.uid(), name, position, created_at)`, unique `(user_id, lower(name))`, grants + RLS `user_id = auth.uid()`.
- `src/lib/gym.ts`: `fetchCategories()` (si és buida, fa seed amb categories distintes dels exercicis de l'usuari + `CATEGORIES` per defecte), `createCategory(name)`, `deleteCategory(id, moveTo?)` (fa update de `exercises.category` i després esborra). `CATEGORIES` queda només com a llista per defecte.
- Query `["categories", userId]` a `src/routes/index.tsx`, passada a `ExerciseManager`, `LogForm` (via CalendarView), `Analysis`/`ExerciseFilter` i `WorkoutBuilder`.
- Nou component `CategoryManager.tsx` (dialog + alert-dialog + select), invalida `["categories"]` i `["exercises"]`.
