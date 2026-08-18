# Ordenar exercicis del dia per ordre de creació

Al tab "Calendari", els exercicis del dia seleccionat s'ordenaran segons el moment en què es van registrar per primera vegada aquell dia (el primer exercici creat aquell dia apareix primer, el segon després, etc.). Afegir noves sèries a un exercici ja existent no modificarà la seva posició.

## Canvis

- `src/components/gym/CalendarView.tsx`:
  - Agrupar les sèries del dia per `exercise_id` (no només per nom).
  - Dins de cada exercici, ordenar les sèries per `set_number` ascendent.
  - Ordenar els grups d'exercicis segons el `created_at` més antic de les seves sèries d'aquell dia.
  - Mantenir la resta de la interfície (targeta del dia, botons ràpids, formulari) igual.

## Fora d'abast

- Cap canvi a la base de dades ni a les polítiques d'accés.
- No es modifica l'ordre de les sèries dins d'un mateix exercici (es manté per número de sèrie).
