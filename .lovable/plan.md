# Capçalera de les targetes d'exercici al Calendari

## Què canvia

A la pestanya **Calendari**, cada exercici registrat es mostra en una targeta amb el
nom de l'exercici a l'esquerra i, a la dreta, els controls. Ara el nom va acompanyat
d'una icona de mancuerna i la categoria apareix com a etiqueta després dels botons
de pujar/baixar.

Després del canvi:

- L'exercici ja no porta la icona de mancuerna al costat del nom: només el nom.
- A la dreta, l'ordre passa a ser: **icona de la categoria → nom de la categoria → botons pujar/baixar → paperera d'eliminar**.
- La icona de la categoria és la que s'hagi triat a «Gestionar categories» (o la
  per defecte del grup), de manera que Pit, Esquena, Cames... es reconeixen de cop.

```text
ABANS                                            DESPRÉS
────────────────────────────────────────         ────────────────────────────────────────
🏋️ Press de banc      [↑|↓]  [Pit]  🗑          Press de banc      [♥] Pit  [↑|↓]  🗑
```

Res més canvia: les sèries, els botons "Repetir" / "+ Sèrie", l'edició i els
diàlegs de confirmació es queden igual.

## Com es fa

- **`src/components/gym/CalendarView.tsx`** — component `DayExerciseCard`:
  - Suprimir la icona de mancuerna que precedeix el nom de l'exercici (línia ~193).
  - Reordenar el grup de la dreta (línees ~195-230): primer un element amb la icona
    de la categoria i el seu nom, després el bloc de fletxes ↑/↓ i finalment la
    paperera.
  - Obtenir la icona amb el hook ja existents `useCategoryIcon()`
    (`src/components/gym/category-icons.tsx`), passant la categoria de
    `list[0]?.exercise?.category`.
  - Mantenir la importació de `Dumbbell`, que segueix fent servei al quadre
    "Exercicis totals" del capçal del mes (línia ~628).
- **Mòbil**: el capçal permetrà que els elements passin de línia si cal, i la
  icona+nom de la categoria no s'espremerà, perquè els botons segueixin accessibles
  en pantalles estretes.

## Detalls tècnics

- `useCategoryIcon()` retorna una funció `(nom: string) => LucideIcon` que prioritza
  la icona personalitzada de la taula `exercise_categories.icon`, després la de per
  defecte pel nom, i finalment la mancuerna. S'anomena `iconFor` dins
  `DayExerciseCard`, com a la resta de components (LogForm, ExerciseManager,
  ExerciseFilter, Analysis).
- Si un registre no tingués categoria, es continua mostrant el nom de l'exercici
  sense bloquejar la targeta (la icona cau en la per defecte).
- Cap canvi de base de dades ni d'script SQL: només presentació.
- No cal reiniciar el servidor; la compilació es verifica amb el registre de
  build i una comprovació visual del Calendari.
