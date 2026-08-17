# Millora del flux "Registrar exercici / sèries"

## Objectiu
Substituir el desplegable actual d'exercicis del `LogForm` per un selector pas a pas més visual i còmode des del mòbil:
1. Primer, triar grup muscular (icones quadrades).
2. Després, triar exercici dins d'aquell grup.
3. Finalment, omplir pes, reps i durada.

## Canvis previstos

### 1. Refactor de `src/components/gym/LogForm.tsx`
- Dividir el formulari en tres passos dins del mateix component:
  - **Pas 1 — Grup muscular:** graella de botons quadrats amb icona i nom del grup, igual que a `ExerciseManager`. Al clicar un grup es passa al pas 2.
  - **Pas 2 — Exercici:** llista d'exercicis del grup seleccionat (ordenats alfabèticament), amb un botó "+ Nou exercici" al final. Al clicar un exercici existent es passa al pas 3. Si es clica "Nou exercici", es mostren els camps de nom i categoria (la categoria ja ve preomplerta amb el grup triat).
  - **Pas 3 — Detalls:** camps de pes, reps i durada (mateixa estructura d'sets actual), més el botó "Guardar entrenament".
- Afegir un botó "Tornar enrere" a cada pas per poder canviar de grup o exercici sense guardar.
- Mantenir la lògica de mutació, validació, dates fixes i callback `onDone`.

### 2. Compartir icones de grup muscular
- Extreure el mapa `CATEGORY_ICONS` de `ExerciseManager.tsx` a un fitxer reutilitzable (per exemple `src/lib/gym.ts` o un nou `src/components/gym/category-icons.tsx`) perquè `LogForm` i `ExerciseManager` usin els mateixos icones.

### 3. Integració amb `CalendarView.tsx`
- `CalendarView` ja renderitza `LogForm` directament. No es requereixen canvis estructurals, però s'ha de revisar que l'altura/scroll del formulari segueixi sent còmoda després del canvi de layout.

### 4. Estil i responsive
- Mantenir la paleta "Charcoal & Ember" i els components `panel` existents.
- Assegurar que la graella de grups musculars funcioni bé en mòbil (3 columnes) i escriptori (fila o graella més àmplia).
- Fer que els botons d'exercici tinguin una àrea de toc prou gran per a smartphones.

### 5. Verificació
- Compilar el projecte (`bun run build`) per assegurar que no hi ha errors de tipus.
- Revisar visualment el flux al preview per confirmar que els tres passos es mostren correctament.
