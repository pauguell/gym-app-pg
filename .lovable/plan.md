# Canviar la icona de cada categoria

## Què veuràs
- A "Gestionar categories", cada categoria tindrà la seva icona actual a l'esquerra. En prémer-la s'obre un selector amb una graella d'icones; en triar-ne una es guarda i s'actualitza a tot arreu (Exercicis, Calendari/registre, Workouts, Anàlisi).
- En afegir una categoria nova també es podrà triar la icona (per defecte, mancuerna).
- Les categories actuals mantenen la icona que tenen ara fins que la canviïs.

## Icones disponibles (~24)
Les actuals (mancuerna, cor amb pols, activitat, petjades, fletxes horitzontals, mà, cercle, formes) més: pesa russa (bicep/flexed), bicicleta, persona corrent, natació/ones, cronòmetre, foc, llamp, objectiu, muntanya, trofeu, cor, múscul/força, salt, estirament (persona), escala, rellotge de sorra, onades, peu, cames, cervell (mobilitat/focus).

## Base de dades
Cal executar un petit script al teu Supabase (te'l donaré):
`ALTER TABLE public.exercise_categories ADD COLUMN IF NOT EXISTS icon text;`
Si encara no l'has executat, l'app continua funcionant amb les icones per defecte.

## Detalls tècnics
- `category-icons.tsx`: catàleg `ICON_OPTIONS` (clau → LucideIcon) i helper `getCategoryIcon(name, categories)` que usa `category.icon` si existeix, si no el mapa actual per nom, si no Dumbbell.
- `gym.ts`: `Category.icon?: string | null`; `updateCategoryIcon(id, icon)`; `createCategory` accepta icona opcional; error clar si falta la columna.
- `CategoryManager.tsx`: botó d'icona per fila + popover/diàleg amb graella; selector a la fila d'afegir.
- Substituir `CATEGORY_ICONS[c] ?? Dumbbell` a LogForm, ExerciseManager, ExerciseFilter i Analysis per `getCategoryIcon` amb `useCategories()`.
