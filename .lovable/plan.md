# Redisseny del capçalera i estadístiques del calendari

## Objectiu

Millorar la vista de Calendari:
- Eliminar les 4 targetes grans de estadístiques globals del capdamunt.
- Afegir 3 targetes petites que mostrin les dades del **mes seleccionat**: dies entrenats, exercicis totals i sèries totals.
- Col·locar les pestanyes "Calendari" / "Anàlisi" just a sota de la capçalera amb el botó "Tancar sessió".
- Generar una captura de pantalla prèvia abans de publicar.

## Canvis

### `src/routes/index.tsx`
- Eliminar la secció de 4 targetes d'estadístiques globals (`StatCard` i el `section` que les conté).
- Eliminar els imports d'icones que ja no es facin servir (`Activity`, `Flame`, `Timer`) i la funció `StatCard` si no es reutilitza.
- Moure el component `<Tabs>` perquè quedi just a sota de `<header>`, sense cap secció d'estadístiques al mig.
- Mantenir el `loading` i el rendering condicional del contingut de les pestanyes.

### `src/components/gym/CalendarView.tsx`
- Calcular estadístiques del mes actiu (`cursor`) a partir de `sets`:
  - `diesEntrenats`: nombre de dies amb almenys una sèrie dins el mes.
  - `exercicisTotals`: nombre d'exercicis diferents tocats durant el mes.
  - `seriesTotals`: nombre total de sèries del mes.
- Afegir 3 targetes compactes (per exemple, dins del `CardHeader` del calendari o just per sobre de la graella) que mostrin aquests 3 valors amb etiquetes en català.
- Preservar tota la funcionalitat existent del calendari, selecció de dia, formulari i botons ràpids.

### Verificació visual
- Generar una captura de pantalla del preview amb Playwright (escriptori i mòbil) perquè l'usuari pugui veure el resultat abans de publicar.

## No es toca
- Lògica de dades (`src/lib/gym.ts`), autenticació, RLS ni rutes.
- Funcionalitat de registre/eliminació dins del calendari.
- Paleta de colors, tipografia i estil actuals.
