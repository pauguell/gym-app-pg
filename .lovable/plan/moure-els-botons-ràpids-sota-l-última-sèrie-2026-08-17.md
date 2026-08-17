# Moure els botons ràpids sota l’última sèrie

## Objectiu
Fer més còmode des del mòbil el registre ràpid de sèries: els botons de **Repetir** i **+ Sèrie** d’un exercici passen de la capçalera a sota de l’última sèrie registrada.

## Canvis previstos

### `src/components/gym/CalendarView.tsx`
- Al component `DayExerciseCard`:
  - Treure els dos botons icona (`Copy`, `PlusCircle`) de la capçalera de l’exercici.
  - Deixar la capçalera només amb el nom, categoria i l’icona del pes.
  - Afegir una fila de controls just després del llistat de sèries (`list.map(...)`):
    - Botó principal d’acció **“+ Sèrie”** amb text visible i icona.
    - Botó secundari **“Repetir última”** amb text visible i icona.
    - Ambdós amb `size="sm"` o `size="default"` i prou alt per a polsar fàcilment des del mòbil.
  - Mantenir el mini-formulari que ja apareix quan es prem **+ Sèrie**.
  - Mantenir la funcionalitat existent: copiar l’última sèrie, obrir formulari omplert amb l’última sèrie, guardar i cancel·lar.

### Disseny responsive
- La fila de controls usarà `grid grid-cols-2 gap-2` perquè els dos botons ocupin tota l’amplada en mòbil i no quedin massa petits.
- En pantalles més grans (`sm:`) es poden deixar com a fila flexible.

## Verificació
1. Compilar TypeScript (`bunx tsgo`).
2. Fer una captura de pantalla amb Playwright en viewport de mòbil (`393x852`) i en escriptori (`1280x1800`) mostrant un dia amb exercicis, per veure els botons a sota de l’última sèrie.
3. Mostrar la captura a l’usuari abans de publicar.
