# Millores a la pestanya "Anàlisi"

Canvis només dins `src/components/gym/Analysis.tsx` (i, si cal, un petit helper a `src/lib/gym.ts`). La resta de l'app no es toca.

## A. Treure "Últims entrenaments"
S'elimina la sub-pestanya i tot el càlcul associat.

## B. Targetes de "Rècords"
La línia inferior passa de "Últim: 12/08/2026 · 24 sèries" a:

```text
Última sèrie: 80 kg x 8 reps · 12/08/2026
```

Es mostra la darrera sèrie registrada (data més recent, i dins la data el número de sèrie més alt), amb el mateix format de detalls que ja fa servir la resta de l'app (pes/reps/durada segons el tipus). La resta de la targeta (1RM estimat, millor sèrie, categoria) queda igual.

## C. Pestanya "Evolució"
- S'elimina el gràfic "Volum total per dia".
- El gràfic de 1RM passa a considerar només exercicis de tipus **Força** (`strength`):
  - Eix X: data (`performed_on`), ordenada cronològicament.
  - Eix Y: 1RM estimat = `weight_kg * (1 + reps / 30)`, agafant el **màxim per dia**.
  - Tooltip: mostra el 1RM, i el pes i les repeticions reals de la sèrie que ha generat aquest màxim.
  - Si amb els filtres actuals no hi ha cap exercici de força, es mostra un missatge indicant que aquest gràfic no és rellevant per aquest tipus d'exercici, en comptes del gràfic buit.

## D. Nova sub-pestanya "Distribució Muscular"
Gràfic de barres apilades amb recharts (ja instal·lat):
- Agrupació per setmana natural (dilluns–diumenge) segons `performed_on`; etiqueta tipus "11-17 ag.".
- Eix Y: nombre total de sèries.
- Apilat per `category` (grup muscular), amb un color per categoria reutilitzant els accents existents.
- Només sèries d'exercicis `strength` i `isometric` (s'exclou `cardio`).
- Llegenda i tooltip amb el desglossament per grup muscular.

Els filtres de categoria/exercici de dalt segueixen aplicant-se a tots els gràfics.

## Detalls tècnics
- Tots els gràfics dins `ResponsiveContainer`, alçada reduïda en mòbil, marges compactes i etiquetes d'eix amb font petita; els `TabsTrigger` es mantenen en una fila amb text abreujat en pantalles petites.
- Colors via tokens del tema (`var(--chart-1..5)`), sense colors hardcoded.
- El càlcul de 1RM continua fent servir `estimate1RM` de `src/lib/gym.ts`; s'hi pot afegir un helper d'agrupació setmanal.
