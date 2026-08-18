# Camps de sèrie segons el tipus d'exercici

Limitar els camps que es poden registrar segons `exercise_type`:

| Tipus | Camps visibles |
| --- | --- |
| Força | Pes (kg) + Reps (sense durada) |
| Cardio | Durada (min) només |
| Isomètric | Reps només |

## Abast

1. **Formulari de registre nou** (`LogForm`): un cop triat l'exercici, mostrar només els camps permesos pel seu tipus, tant a la vista mòbil (targetes) com a la de taula.
2. **Edició inline d'una sèrie** (`CalendarView`): els mateixos camps només.
3. **Formulari "+ Sèrie" per exercici** (`CalendarView`): els mateixos camps només.
4. **Botó "Repetir"**: copia només els camps permesos; la resta queda buida.
5. **Validació**: el missatge d'error s'adapta al tipus (p. ex. "Afegeix la durada" per a cardio) i els camps no permesos es desen com a `null`.

## Detalls tècnics

- `fetchSets` avui no porta `exercise_type` dins la relació `exercise`; cal afegir-lo al `select` perquè el calendari conegui el tipus de cada sèrie.
- Crear un helper compartit (p. ex. `fieldsForType(type)` a `src/lib/gym.ts`) que retorni `{ weight, reps, duration }` booleans, i utilitzar-lo a `LogForm.tsx` i `CalendarView.tsx` per renderitzar camps i validar.
- Els registres existents no es modifiquen; només s'oculten camps a l'edició futura.
