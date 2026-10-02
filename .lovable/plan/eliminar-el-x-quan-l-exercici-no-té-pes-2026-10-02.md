# Eliminar el "x" quan l'exercici no té pes

## Què canvia per a tu
Quan un exercici no registra pes (només repeticions), el resum de la sèrie deixa de mostrar "x" al davant del número (ara mostra p. ex. "x 10 reps" → passarà a mostrar "10 reps").

Això afecta els dos llocs on es mostra el resum:
- **Calendari**: el resum de cada sèrie registrada.
- **Workouts**: el resum de sèries de cada exercici a les targetes de workout.

Quan l'exercici SÍ té pes, el format es manté igual ("60 kg x 10 reps").

## Detalls tècnics
- `describeSet()` a `src/lib/gym.ts` (línia 394) fa sempre `parts.push(\`x ${s.reps} reps\`)`. Cal afegir el prefix `x` només quan ja hi ha un pes a `parts` (és a dir, quan `s.weight_kg` existeix i és > 0).
- `describeSet` és l'única font d'aquests resums (l'usen `CalendarView.tsx` i `WorkoutBuilder.tsx`), així que un sol canvi cobreix els dos casos.

## Verificació
- Build sense errors.
- Exercici només amb reps: el resum mostra "10 reps" sense "x".
- Exercici amb pes + reps: el resum continua mostrant "60 kg x 10 reps".
- Exercici amb temps: el resum continua mostrant "20 min".
