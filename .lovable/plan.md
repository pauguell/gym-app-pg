# Editar sèries des del calendari

Afegir un botó d'edició (icona de llapis) al costat del botó d'eliminar per a cada sèrie ja registrada dins la targeta del dia. En prémer-lo, la fila es transforma en un mini-formulari editable amb pes, reps i durada, amb botons de Guardar i Cancel·lar.

## Canvis

### 1. Backend (`src/lib/gym.ts`)
- Nova funció `updateSet(id, values)` que actualitzi `weight_kg`, `reps` i `duration_min` d'una sèrie concreta.
- Verificar propietat comprovant `user_id` de la sèrie abans d'actualitzar (o filtrant per `user_id` a la query).

### 2. UI (`src/components/gym/CalendarView.tsx`)
- Al `DayExerciseCard`, afegir estat local per controlar quina sèrie s'està editant (`editingId`) i els valors temporals (`editRow`).
- Al costat de cada botó d'eliminar, afegir un botó amb icona `Pencil` per activar l'edició.
- Quan una sèrie està en mode edició, mostrar inputs de pes, reps i durada (mateix estil que el formulari d'afegir sèrie) i botons Guardar / Cancel·lar.
- En desar, cridar `updateSet` i invalidar les queries; en cancel·lar, sortir del mode edició sense canvis.
- El botó "+ Sèrie" i "Repetir" es mantenen igual.

## Verificació
- Build passa.
- Cada sèrie registrada mostra els botons d'editar i eliminar.
- L'edició canvia els valors i es reflecteix després de guardar.
- Cancel·lar no modifica la sèrie.
